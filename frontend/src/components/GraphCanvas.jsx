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
      "font-size": "10px",
      color: "#222",
      "text-valign": "center",
      "text-halign": "center",
    },
  },
  {
    selector: "edge",
    style: {
      width: 1.5,
      "line-color": "#cccccc",
      "target-arrow-color": "#cccccc",
      "target-arrow-shape": "triangle",
      "curve-style": "bezier",
      label: "data(type)",
      "font-size": "7px",
      color: "#888",
    },
  },
];

export function GraphCanvas({ elements, onNodeClick }) {
  const containerRef = useRef(null);
  const cyRef = useRef(null);
  const onNodeClickRef = useRef(onNodeClick);
  onNodeClickRef.current = onNodeClick;

  useEffect(() => {
    const cy = cytoscape({
      container: containerRef.current,
      elements,
      style: CY_STYLE,
      layout: { name: "cose", animate: false },
    });
    cy.on("tap", "node", (evt) => onNodeClickRef.current(evt.target.id()));
    cyRef.current = cy;
    return () => cy.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.json({ elements });
    cy.layout({ name: "cose", animate: false }).run();
  }, [elements]);

  return (
    <div
      ref={containerRef}
      data-testid="graph-canvas"
      style={{ width: "100%", height: "100%" }}
    />
  );
}
