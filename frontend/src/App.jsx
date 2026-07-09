import { useEffect, useMemo, useState } from "react";
import { fetchNode, fetchSeed, naturalQuery, searchNodes } from "./api/client.js";
import { DetailPanel } from "./components/DetailPanel.jsx";
import { FilterControl } from "./components/FilterControl.jsx";
import { GraphCanvas } from "./components/GraphCanvas.jsx";
import { QueryBar } from "./components/QueryBar.jsx";
import { ResizeHandle } from "./components/ResizeHandle.jsx";
import { SearchBar } from "./components/SearchBar.jsx";
import { NODE_TYPES } from "./constants.js";
import { mergeGraph } from "./graph/merge.js";
import { toElements } from "./graph/style.js";
import { useResizable } from "./hooks/useResizable.js";

export default function App() {
  const [graph, setGraph] = useState({ nodes: [], edges: [] });
  const [activeTypes, setActiveTypes] = useState(NODE_TYPES);
  const [selectedId, setSelectedId] = useState(null);
  const [expandedIds, setExpandedIds] = useState(() => new Set());

  const sidebar = useResizable({ axis: "x", initial: 200, min: 140, max: 420 });
  const header = useResizable({ axis: "y", initial: 56, min: 44, max: 160 });
  const detail = useResizable({ axis: "y", inverted: true, initial: 220, min: 120, max: 500 });

  useEffect(() => {
    fetchSeed().then(setGraph);
  }, []);

  async function handleNodeClick(id) {
    setSelectedId(id);
    // Neighbors are fetched once per node; re-selecting a known node just
    // updates the highlight and detail panel without reshuffling the graph.
    if (expandedIds.has(id)) return;
    const neighbors = await fetchNode(id);
    setExpandedIds((current) => new Set(current).add(id));
    setGraph((current) => mergeGraph(current, neighbors));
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

  const detailHeight = selectedNode ? detail.size : 0;
  const gridStyle = {
    gridTemplateColumns: `${sidebar.size}px 1fr`,
    gridTemplateRows: `${header.size}px 1fr ${detailHeight}px`,
  };

  return (
    <div className="app" style={gridStyle}>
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
        />
      </main>

      {selectedNode && (
        <div className="app-detail">
          <ResizeHandle
            orientation="horizontal"
            handleProps={detail.handleProps}
            label="Resize details"
            className="resize-handle--detail"
          />
          <DetailPanel
            node={selectedNode}
            relationshipCount={relationshipCount}
            onClose={() => setSelectedId(null)}
          />
        </div>
      )}
    </div>
  );
}
