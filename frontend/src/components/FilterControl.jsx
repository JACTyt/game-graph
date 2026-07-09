import { nodeColor } from "../graph/style.js";

export function FilterControl({ types, active, onToggle }) {
  return (
    <div className="filter-control">
      {types.map((type) => {
        const on = active.includes(type);
        return (
          <label key={type} className={`filter-chip${on ? " is-on" : ""}`}>
            <input
              type="checkbox"
              checked={on}
              onChange={() => onToggle(type)}
              aria-label={type}
            />
            <span className="filter-chip__dot" style={{ backgroundColor: nodeColor(type) }} />
            <span className="filter-chip__label">{type}</span>
          </label>
        );
      })}
    </div>
  );
}
