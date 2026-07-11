import { useEffect, useMemo, useState } from "react";
import {
  expandNode,
  fetchEnrichment,
  fetchNode,
  fetchNodeImages,
  fetchSeed,
  naturalQuery,
  searchNodes,
} from "./api/client.js";
import { DetailPanel } from "./components/DetailPanel.jsx";
import { FilterControl } from "./components/FilterControl.jsx";
import { GraphCanvas } from "./components/GraphCanvas.jsx";
import { GraphToolbar } from "./components/GraphToolbar.jsx";
import { QueryBar } from "./components/QueryBar.jsx";
import { ResizeHandle } from "./components/ResizeHandle.jsx";
import { SearchBar } from "./components/SearchBar.jsx";
import { NODE_TYPES } from "./constants.js";
import { mergeGraph } from "./graph/merge.js";
import { removeNodes, subNodeIds } from "./graph/prune.js";
import { toElements } from "./graph/style.js";
import { useMediaQuery } from "./hooks/useMediaQuery.js";
import { useResizable } from "./hooks/useResizable.js";

export default function App() {
  const [graph, setGraph] = useState({ nodes: [], edges: [] });
  const [activeTypes, setActiveTypes] = useState(NODE_TYPES);
  const [selectedId, setSelectedId] = useState(null);
  const [expandedIds, setExpandedIds] = useState(() => new Set());
  const [enrichment, setEnrichment] = useState(null);
  const [enrichLoading, setEnrichLoading] = useState(false);
  const [images, setImages] = useState({});
  const [expanding, setExpanding] = useState(false);
  const [actionNote, setActionNote] = useState("");

  const compact = useMediaQuery("(max-width: 900px)");
  const sidebar = useResizable({ axis: "x", initial: 200, min: 140, max: 420 });
  const header = useResizable({ axis: "y", initial: 56, min: 44, max: 160 });
  const detail = useResizable({ axis: "x", inverted: true, initial: 400, min: 300, max: 680 });

  useEffect(() => {
    fetchSeed().then(setGraph);
  }, []);

  // Pull a live Wikipedia summary for the selected node. Cancels on rapid
  // re-selection so a slow response can't overwrite a newer one.
  useEffect(() => {
    if (!selectedId) {
      setEnrichment(null);
      setEnrichLoading(false);
      return;
    }
    let active = true;
    setEnrichment(null);
    setEnrichLoading(true);
    setActionNote("");
    fetchEnrichment(selectedId).then((data) => {
      if (!active) return;
      setEnrichment(data);
      setEnrichLoading(false);
    });
    return () => {
      active = false;
    };
  }, [selectedId]);

  // Lazily fetch wiki thumbnails for nodes we haven't looked up yet. Misses are
  // stored as null so we never re-request them.
  useEffect(() => {
    const missing = graph.nodes.map((n) => n.id).filter((id) => !(id in images));
    if (!missing.length) return;
    let active = true;
    fetchNodeImages(missing).then((map) => {
      if (!active) return;
      setImages((prev) => {
        const next = { ...prev };
        for (const id of missing) next[id] = map[id] ?? null;
        return next;
      });
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graph]);

  // Clicking a node only reads it — selection never mutates the graph, so the
  // layout stays put. Growing the graph is an explicit toolbar action.
  function handleNodeClick(id) {
    setSelectedId(id);
  }

  async function handleLoadNeighbors(id) {
    if (expandedIds.has(id)) {
      setActionNote("Neighbors already loaded.");
      return;
    }
    const neighbors = await fetchNode(id);
    setExpandedIds((current) => new Set(current).add(id));
    const added = neighbors.nodes?.length ?? 0;
    setActionNote(added ? `Loaded ${added} connected node${added === 1 ? "" : "s"}.` : "No new neighbors.");
    setGraph((current) => mergeGraph(current, neighbors));
  }

  async function handleExpand(id) {
    setExpanding(true);
    setActionNote("");
    const fragment = await expandNode(id);
    setExpanding(false);
    const added = fragment.edges?.length ?? 0;
    setActionNote(
      added
        ? `Added ${added} connection${added === 1 ? "" : "s"} from Wikidata.`
        : "No new connections found.",
    );
    setGraph((current) => mergeGraph(current, fragment));
  }

  function handleRemove(mode) {
    if (!selectedNode) return;
    const id = selectedNode.id;
    const subs = subNodeIds(graph, id);
    const ids = mode === "node" ? [id] : mode === "sub" ? subs : [id, ...subs];
    if (!ids.length) return;
    setGraph((current) => removeNodes(current, ids));
    setExpandedIds((current) => {
      const next = new Set(current);
      ids.forEach((x) => next.delete(x));
      return next;
    });
    if (mode !== "sub") setSelectedId(null);
    setActionNote(`Removed ${ids.length} node${ids.length === 1 ? "" : "s"}.`);
  }

  function resetGraph(next) {
    setSelectedId(null);
    setExpandedIds(new Set());
    setGraph(next);
  }

  async function handleSearch(query) {
    resetGraph(await searchNodes(query));
  }

  async function handleQuery(question) {
    const result = await naturalQuery(question);
    if (result.ok) {
      resetGraph(result.graph);
      return { ok: true };
    }
    return { ok: false, message: result.message };
  }

  function toggleType(type) {
    setActiveTypes((current) =>
      current.includes(type) ? current.filter((t) => t !== type) : [...current, type],
    );
  }

  const elements = useMemo(() => {
    const visibleNodeIds = new Set(
      graph.nodes.filter((n) => activeTypes.includes(n.type)).map((n) => n.id),
    );
    const filtered = {
      nodes: graph.nodes.filter((n) => visibleNodeIds.has(n.id)),
      edges: graph.edges.filter(
        (e) => visibleNodeIds.has(e.source) && visibleNodeIds.has(e.target),
      ),
    };
    return toElements(filtered);
  }, [graph, activeTypes]);

  const selectedNode = useMemo(
    () => graph.nodes.find((n) => n.id === selectedId) ?? null,
    [graph, selectedId],
  );

  const relationshipCount = useMemo(
    () =>
      selectedId
        ? graph.edges.filter((e) => e.source === selectedId || e.target === selectedId).length
        : 0,
    [graph, selectedId],
  );

  const subCount = useMemo(
    () => (selectedNode ? subNodeIds(graph, selectedNode.id).length : 0),
    [graph, selectedNode],
  );

  // On narrow screens the detail panel becomes a fixed overlay drawer instead
  // of a grid column, so it never crushes the graph.
  const detailWidth = selectedNode && !compact ? detail.size : 0;
  const gridStyle = compact
    ? {
        gridTemplateColumns: `${sidebar.size}px 1fr`,
        gridTemplateRows: `${header.size}px 1fr`,
      }
    : {
        gridTemplateColumns: `${sidebar.size}px 1fr ${detailWidth}px`,
        gridTemplateRows: `${header.size}px 1fr`,
      };

  return (
    <div className={`app${compact ? " app--compact" : ""}`} style={gridStyle}>
      <header className="app-header">
        <div className="brand">
          <svg className="brand__mark" viewBox="0 0 32 32" aria-hidden="true">
            <line x1="7" y1="9" x2="16" y2="16" />
            <line x1="25" y1="7" x2="16" y2="16" />
            <line x1="16" y1="16" x2="10" y2="25" />
            <line x1="16" y1="16" x2="24" y2="24" />
            <circle cx="7" cy="9" r="3" className="brand__dot brand__dot--a" />
            <circle cx="25" cy="7" r="3" className="brand__dot brand__dot--b" />
            <circle cx="16" cy="16" r="4" className="brand__dot brand__dot--c" />
            <circle cx="10" cy="25" r="3" className="brand__dot brand__dot--d" />
            <circle cx="24" cy="24" r="3" className="brand__dot brand__dot--e" />
          </svg>
          <span className="brand__text">
            <span className="brand__name">GameGraph</span>
            <span className="brand__tag">industry knowledge graph</span>
          </span>
        </div>
        <div className="header-tools">
          <SearchBar onSearch={handleSearch} />
          <QueryBar onSubmit={handleQuery} />
        </div>
        <ResizeHandle
          orientation="horizontal"
          handleProps={header.handleProps}
          label="Resize header"
          className="resize-handle--header"
        />
      </header>

      <aside className="app-sidebar">
        <div className="sidebar-inner">
          <p className="eyebrow">Filter · Legend</p>
          <FilterControl types={NODE_TYPES} active={activeTypes} onToggle={toggleType} />
        </div>
        <ResizeHandle
          orientation="vertical"
          handleProps={sidebar.handleProps}
          label="Resize sidebar"
          className="resize-handle--sidebar"
        />
      </aside>

      <main className="app-canvas">
        <GraphCanvas
          elements={elements}
          onNodeClick={handleNodeClick}
          selectedId={selectedId}
          images={images}
        />
        {selectedNode && (
          <GraphToolbar
            node={selectedNode}
            subCount={subCount}
            onLoadNeighbors={() => handleLoadNeighbors(selectedNode.id)}
            onExpand={() => handleExpand(selectedNode.id)}
            expanding={expanding}
            onRemove={handleRemove}
            note={actionNote}
          />
        )}
      </main>

      {selectedNode && (
        <div className={`app-detail${compact ? " app-detail--drawer" : ""}`}>
          {!compact && (
            <ResizeHandle
              orientation="vertical"
              handleProps={detail.handleProps}
              label="Resize details"
              className="resize-handle--detail"
            />
          )}
          <DetailPanel
            node={selectedNode}
            relationshipCount={relationshipCount}
            onClose={() => setSelectedId(null)}
            enrichment={enrichment}
            loading={enrichLoading}
          />
        </div>
      )}
    </div>
  );
}
