import { useEffect, useMemo, useState } from "react";
import { fetchNode, fetchSeed, naturalQuery, searchNodes } from "./api/client.js";
import { FilterControl } from "./components/FilterControl.jsx";
import { GraphCanvas } from "./components/GraphCanvas.jsx";
import { QueryBar } from "./components/QueryBar.jsx";
import { SearchBar } from "./components/SearchBar.jsx";
import { NODE_TYPES } from "./constants.js";
import { mergeGraph } from "./graph/merge.js";
import { toElements } from "./graph/style.js";

export default function App() {
  const [graph, setGraph] = useState({ nodes: [], edges: [] });
  const [activeTypes, setActiveTypes] = useState(NODE_TYPES);

  useEffect(() => {
    fetchSeed().then(setGraph);
  }, []);

  async function handleNodeClick(id) {
    const neighbors = await fetchNode(id);
    setGraph((current) => mergeGraph(current, neighbors));
  }

  async function handleSearch(query) {
    const result = await searchNodes(query);
    setGraph(result);
  }

  async function handleQuery(question) {
    const result = await naturalQuery(question);
    if (result.ok) {
      setGraph(result.graph);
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

  return (
    <div className="app">
      <header className="app-header">
        <h1>GameGraph</h1>
        <SearchBar onSearch={handleSearch} />
        <QueryBar onSubmit={handleQuery} />
      </header>
      <aside className="app-sidebar">
        <FilterControl types={NODE_TYPES} active={activeTypes} onToggle={toggleType} />
      </aside>
      <main className="app-canvas">
        <GraphCanvas elements={elements} onNodeClick={handleNodeClick} />
      </main>
    </div>
  );
}
