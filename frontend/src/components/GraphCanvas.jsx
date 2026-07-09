import cytoscape from "cytoscape";
import { useEffect, useRef } from "react";

const CY_STYLE = [
  {
    selector: "node",
    style: {
      "background-color": "data(color)",
      width: "data(size)",
      height: "data(size)",
      label: "data(label)",
      "font-family": "Inter, system-ui, sans-serif",
      "font-size": "11px",
      "font-weight": 500,
      color: "#cdd3e0",
      "text-valign": "bottom",
      "text-halign": "center",
      "text-margin-y": 4,
      "text-outline-width": 2,
      "text-outline-color": "#0e1118",
      "border-width": 1,
      "border-color": "#0e1118",
    },
  },
  {
    selector: "node.selected",
    style: {
      "border-width": 3,
      "border-color": "#4cc2ff",
      "overlay-color": "#4cc2ff",
      "overlay-opacity": 0.18,
      "overlay-padding": 8,
      color: "#ffffff",
      "z-index": 20,
    },
  },
  {
    selector: "edge",
    style: {
      width: 1.2,
      "line-color": "#323c4e",
      "target-arrow-color": "#323c4e",
      "target-arrow-shape": "triangle",
      "arrow-scale": 0.8,
      "curve-style": "bezier",
      label: "data(type)",
      "font-family": "JetBrains Mono, monospace",
      "font-size": "7px",
      color: "#5b6478",
      "text-outline-width": 2,
      "text-outline-color": "#0e1118",
    },
  },
];

const LAYOUT = { name: "cose", animate: false, fit: true, padding: 40 };

function elementSignature(elements) {
  return elements
    .map((el) => el.data.id)
    .sort()
    .join(",");
}

export function GraphCanvas({ elements, onNodeClick, selectedId }) {
  const containerRef = useRef(null);
  const cyRef = useRef(null);
  const signatureRef = useRef("");
  const onNodeClickRef = useRef(onNodeClick);
  onNodeClickRef.current = onNodeClick;

  useEffect(() => {
    const cy = cytoscape({
      container: containerRef.current,
      elements,
      style: CY_STYLE,
      layout: LAYOUT,
      minZoom: 0.2,
      maxZoom: 3,
    });
    cy.on("tap", "node", (evt) => onNodeClickRef.current(evt.target.id()));
    cyRef.current = cy;
    signatureRef.current = elementSignature(elements);

    // Keep the graph correctly sized when the container changes (panel drags,
    // window resize, or a late first paint that leaves the canvas at 0px).
    const observer = new ResizeObserver(() => cy.resize());
    observer.observe(containerRef.current);

    return () => {
      observer.disconnect();
      cy.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync elements. Only re-run the layout when the set of nodes/edges actually
  // changes — updating selection or re-selecting a known node must not reshuffle.
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    const signature = elementSignature(elements);
    cy.json({ elements });
    if (signature !== signatureRef.current) {
      cy.layout(LAYOUT).run();
      signatureRef.current = signature;
    }
  }, [elements]);

  // Highlight the selected node without touching the layout.
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.nodes?.().removeClass?.("selected");
    if (selectedId) cy.getElementById?.(selectedId)?.addClass?.("selected");
  }, [selectedId, elements]);

  return (
    <div
      ref={containerRef}
      data-testid="graph-canvas"
      style={{ width: "100%", height: "100%" }}
    />
  );
}
