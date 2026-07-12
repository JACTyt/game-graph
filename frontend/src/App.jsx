import { useEffect, useMemo, useState } from "react";
import {
  expandNode,
  fetchEnrichment,
  fetchNode,
  fetchNodeImages,
  fetchSeed,
  naturalQuery,
  registerGraph,
  searchWikidata,
} from "./api/client.js";
import { DetailPanel } from "./components/DetailPanel.jsx";
import { FilterControl } from "./components/FilterControl.jsx";
import { GraphCanvas } from "./components/GraphCanvas.jsx";
import { GraphControls } from "./components/GraphControls.jsx";
import { GraphToolbar } from "./components/GraphToolbar.jsx";
import { QueryBar } from "./components/QueryBar.jsx";
import { ResizeHandle } from "./components/ResizeHandle.jsx";
import { SearchBar } from "./components/SearchBar.jsx";
import { TimelineBar } from "./components/TimelineBar.jsx";
import { NODE_TYPES } from "./constants.js";
import { parseGraph, serializeGraph } from "./graph/io.js";
import { mergeGraph } from "./graph/merge.js";
import { removeNodes, subNodeIds } from "./graph/prune.js";
import { nodeColor, toElements } from "./graph/style.js";
import { deriveEffectiveYears, nodeYear, yearExtent } from "./graph/time.js";
import { useMediaQuery } from "./hooks/useMediaQuery.js";
import { useReplay } from "./hooks/useReplay.js";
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
  const [controlsNote, setControlsNote] = useState("");
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");
  const [timelineOn, setTimelineOn] = useState(true);
  const [expandLimit, setExpandLimit] = useState(24);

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
    const fragment = await expandNode(id, expandLimit);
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

  function loadGraph(next, { clearFilters = false } = {}) {
    setSelectedId(null);
    setExpandedIds(new Set());
    setImages({});
    setActionNote("");
    if (clearFilters) {
      setFilterFrom("");
      setFilterTo("");
    }
    setGraph(next);
  }

  // Search returns a ranked list of Wikidata candidates for the dropdown.
  function handleSearch(query) {
    return searchWikidata(query);
  }

  // Picking a candidate drops it on the canvas (merged), selects it, and
  // registers it so it's immediately expandable/enrichable.
  function handlePickCandidate(candidate) {
    const existing = graph.nodes.find(
      (n) => n.label.toLowerCase() === candidate.label.toLowerCase(),
    );
    if (existing) {
      setSelectedId(existing.id);
      setControlsNote(`"${candidate.label}" is already in the graph.`);
      return;
    }
    const properties = { source: "Wikidata", wikidata: candidate.id.replace(/^wd:/, "") };
    if (candidate.year) properties.year = candidate.year;
    const fragment = {
      nodes: [{ id: candidate.id, type: candidate.type, label: candidate.label, properties }],
      edges: [],
    };
    setGraph((current) => mergeGraph(current, fragment));
    setSelectedId(candidate.id);
    registerGraph(fragment);
    setControlsNote(`Added "${candidate.label}" — expand it to grow.`);
  }

  async function handleQuery(question) {
    const result = await naturalQuery(question);
    if (result.ok) {
      loadGraph(result.graph);
      return { ok: true };
    }
    return { ok: false, message: result.message };
  }

  function handleNewGraph() {
    if (graph.nodes.length && !window.confirm("Clear the current graph and start from scratch?")) {
      return;
    }
    loadGraph({ nodes: [], edges: [] }, { clearFilters: true });
    setControlsNote("Started a new graph.");
  }

  function handleExport() {
    const blob = new Blob([serializeGraph(graph)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "gamegraph.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setControlsNote(`Exported ${graph.nodes.length} nodes.`);
  }

  function handleImportFile(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const next = parseGraph(String(reader.result));
        loadGraph(next, { clearFilters: true });
        registerGraph(next); // re-teach the backend so discovered nodes work again
        setControlsNote(`Imported ${next.nodes.length} nodes.`);
      } catch (err) {
        setControlsNote(err.message ?? "Could not import that file.");
      }
    };
    reader.readAsText(file);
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

  // --- timeline replay ---
  const effectiveYears = useMemo(() => deriveEffectiveYears(graph), [graph]);
  const [dataMin, dataMax] = useMemo(() => yearExtent(effectiveYears), [effectiveYears]);

  // The legend's year filter narrows the replay window to [replayMin, replayMax].
  const [replayMin, replayMax] = useMemo(() => {
    if (dataMin == null || dataMax == null) return [null, null];
    const clamp = (v) => Math.min(dataMax, Math.max(dataMin, v));
    const from = filterFrom !== "" && !Number.isNaN(Number(filterFrom)) ? Number(filterFrom) : null;
    const to = filterTo !== "" && !Number.isNaN(Number(filterTo)) ? Number(filterTo) : null;
    return [clamp(from ?? dataMin), clamp(to ?? dataMax)];
  }, [dataMin, dataMax, filterFrom, filterTo]);

  const replay = useReplay({ min: replayMin, max: replayMax });

  const hiddenIds = useMemo(() => {
    const hidden = new Set();
    if (!timelineOn || replay.year == null || replayMax == null) return hidden;
    for (const [id, year] of effectiveYears) {
      if (year != null && year > replay.year) hidden.add(id);
    }
    return hidden;
  }, [timelineOn, effectiveYears, replay.year, replayMax]);

  function handleToggleTimeline(next) {
    setTimelineOn(next);
    if (!next) replay.pause();
  }

  const markers = useMemo(
    () =>
      graph.nodes
        .map((n) => ({ id: n.id, label: n.label, year: nodeYear(n), color: nodeColor(n.type) }))
        .filter(
          (m) =>
            m.year != null &&
            (replayMin == null || m.year >= replayMin) &&
            (replayMax == null || m.year <= replayMax),
        ),
    [graph, replayMin, replayMax],
  );

  const timelineHeight = dataMin != null ? 76 : 0;

  // On narrow screens the detail panel becomes a fixed overlay drawer instead
  // of a grid column, so it never crushes the graph.
  const detailWidth = selectedNode && !compact ? detail.size : 0;
  const gridStyle = compact
    ? {
        gridTemplateColumns: `${sidebar.size}px 1fr`,
        gridTemplateRows: `${header.size}px 1fr ${timelineHeight}px`,
      }
    : {
        gridTemplateColumns: `${sidebar.size}px 1fr ${detailWidth}px`,
        gridTemplateRows: `${header.size}px 1fr ${timelineHeight}px`,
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
          <SearchBar onSearch={handleSearch} onPick={handlePickCandidate} />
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
          <GraphControls
            onNew={handleNewGraph}
            onImportFile={handleImportFile}
            onExport={handleExport}
          />
          {controlsNote && <p className="controls-note">{controlsNote}</p>}

          <p className="eyebrow">Filter · Legend</p>
          <FilterControl types={NODE_TYPES} active={activeTypes} onToggle={toggleType} />

          <div className="expand-limit">
            <p className="eyebrow">Max per expand</p>
            <select
              className="limit-select"
              value={expandLimit}
              onChange={(e) => setExpandLimit(Number(e.target.value))}
              aria-label="Maximum nodes per Wikidata expansion"
            >
              <option value={12}>12</option>
              <option value={24}>24</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={0}>All</option>
            </select>
          </div>

          {dataMin != null && (
            <div className="year-filter">
              <p className="eyebrow">Timeline range</p>
              <div className="year-filter__inputs">
                <input
                  type="number"
                  className="year-input"
                  value={filterFrom}
                  placeholder={dataMin}
                  onChange={(e) => setFilterFrom(e.target.value)}
                  aria-label="Timeline start year"
                />
                <span className="year-filter__dash">–</span>
                <input
                  type="number"
                  className="year-input"
                  value={filterTo}
                  placeholder={dataMax}
                  onChange={(e) => setFilterTo(e.target.value)}
                  aria-label="Timeline end year"
                />
              </div>
            </div>
          )}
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
          hiddenIds={hiddenIds}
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

      {dataMin != null && (
        <TimelineBar
          min={replayMin}
          max={replayMax}
          year={replay.year}
          playing={replay.playing}
          enabled={timelineOn}
          onToggleEnabled={handleToggleTimeline}
          onToggle={replay.toggle}
          onRestart={replay.restart}
          onScrub={replay.setYear}
          markers={markers}
          onSelectMarker={setSelectedId}
        />
      )}
    </div>
  );
}
