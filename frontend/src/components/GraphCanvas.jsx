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
      "font-size": "13px",
      "font-weight": 500,
      color: "#e8ebf2",
      "text-valign": "bottom",
      "text-halign": "center",
      "text-margin-y": 7,
      "text-wrap": "wrap",
      "text-max-width": "120px",
      "text-outline-width": 3,
      "text-outline-color": "#0e1118",
      "border-width": 1,
      "border-color": "#0e1118",
    },
  },
  {
    selector: "node[image]",
    style: {
      "background-image": "data(image)",
      "background-fit": "cover",
      "background-image-crossorigin": "anonymous",
      "background-color": "#0e1118",
      shape: "round-rectangle",
      width: "data(w)",
      height: "data(h)",
      "border-width": 2,
      "border-color": "data(color)",
    },
  },
  {
    selector: "node.timehidden",
    style: { display: "none" },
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
      label: "data(label)",
      "font-family": "JetBrains Mono, monospace",
      "font-size": "10px",
      color: "#8891a3",
      "text-outline-width": 3,
      "text-outline-color": "#0e1118",
      "text-rotation": "autorotate",
    },
  },
];

const EMPTY_SET = new Set();

const LAYOUT = {
  name: "cose",
  animate: false,
  fit: true,
  padding: 70,
  nodeRepulsion: 9000,
  idealEdgeLength: 170,
  edgeElasticity: 120,
  nodeOverlap: 28,
  gravity: 0.35,
  componentSpacing: 140,
};

function elementSignature(elements) {
  return elements
    .map((el) => el.data.id)
    .sort()
    .join(",");
}

export function GraphCanvas({
  elements,
  onNodeClick,
  selectedId,
  images = {},
  hiddenIds = EMPTY_SET,
}) {
  const containerRef = useRef(null);
  const cyRef = useRef(null);
  const signatureRef = useRef("");
  const prevHiddenRef = useRef(EMPTY_SET);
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

  // Paint wiki thumbnails onto existing nodes as data — never rebuilds the
  // graph, so positions stay put when images arrive after layout. Each node is
  // sized to its image's aspect ratio (portrait cover art → tall node, etc.),
  // anchored to the node's degree-based base size.
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy || !cy.getElementById) return;
    const apply = () => {
      for (const [id, img] of Object.entries(images)) {
        if (!img) continue;
        const node = cy.getElementById(id);
        if (!node || node.empty?.()) continue;
        const base = node.data("size") || 40;
        const maxDim = base * 1.7;
        let w = maxDim;
        let h = maxDim;
        if (img.width && img.height) {
          const aspect = img.width / img.height;
          if (aspect >= 1) h = maxDim / aspect;
          else w = maxDim * aspect;
        }
        node.data("image", img.url);
        node.data("w", w);
        node.data("h", h);
      }
    };
    if (cy.batch) cy.batch(apply);
    else apply();
  }, [images, elements]);

  // Reveal/hide nodes for the timeline replay by toggling a class — no relayout,
  // so revealed nodes keep their laid-out positions. Cytoscape hides edges whose
  // endpoint is display:none automatically. Newly-revealed nodes fade in.
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy || !cy.nodes) return;
    const apply = () => {
      cy.nodes().forEach((node) => {
        const id = node.id();
        const nowHidden = hiddenIds.has(id);
        const wasHidden = prevHiddenRef.current.has(id);
        if (nowHidden) {
          node.addClass("timehidden");
        } else {
          node.removeClass("timehidden");
          if (wasHidden && node.animate) {
            node.style("opacity", 0);
            node.animate({ style: { opacity: 1 } }, { duration: 320 });
          }
        }
      });
    };
    if (cy.batch) cy.batch(apply);
    else apply();
    prevHiddenRef.current = hiddenIds;
  }, [hiddenIds, elements]);

  return (
    <div
      ref={containerRef}
      data-testid="graph-canvas"
      style={{ width: "100%", height: "100%" }}
    />
  );
}
