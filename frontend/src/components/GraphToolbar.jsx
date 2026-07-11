import { CircleMinus, Globe, Scissors, Trash2, Waypoints } from "lucide-react";

/**
 * Floating action bar for the selected node. Clicking a node only reads it;
 * every graph-mutating action (grow / remove) lives here so reading never
 * reshuffles the graph. Button text collapses to icon-only on narrow screens.
 */
export function GraphToolbar({
  node,
  subCount = 0,
  onLoadNeighbors,
  onExpand,
  expanding,
  onRemove,
  note,
}) {
  return (
    <div className="graph-toolbar" role="toolbar" aria-label="Node actions">
      <span className="graph-toolbar__title" title={node.label}>
        {node.label}
      </span>

      <div className="graph-toolbar__group">
        <span className="graph-toolbar__legend">Grow</span>
        <button type="button" onClick={onLoadNeighbors}>
          <Waypoints size={15} aria-hidden="true" />
          <span className="graph-toolbar__text">Neighbors</span>
        </button>
        <button type="button" onClick={onExpand} disabled={expanding}>
          <Globe size={15} aria-hidden="true" />
          <span className="graph-toolbar__text">{expanding ? "Expanding…" : "Wikidata"}</span>
        </button>
      </div>

      <div className="graph-toolbar__group">
        <span className="graph-toolbar__legend">Remove</span>
        <button type="button" className="graph-toolbar__danger" onClick={() => onRemove("node")}>
          <CircleMinus size={15} aria-hidden="true" />
          <span className="graph-toolbar__text">This node</span>
        </button>
        <button
          type="button"
          className="graph-toolbar__danger"
          onClick={() => onRemove("sub")}
          disabled={!subCount}
        >
          <Scissors size={15} aria-hidden="true" />
          <span className="graph-toolbar__text">Sub-nodes{subCount ? ` (${subCount})` : ""}</span>
        </button>
        <button type="button" className="graph-toolbar__danger" onClick={() => onRemove("both")}>
          <Trash2 size={15} aria-hidden="true" />
          <span className="graph-toolbar__text">Node + sub-nodes</span>
        </button>
      </div>

      {note && <span className="graph-toolbar__note">{note}</span>}
    </div>
  );
}
