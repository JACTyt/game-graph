import { nodeColor } from "../graph/style.js";

const HIDDEN_PROPS = new Set(["description"]);

function formatKey(key) {
  return key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function DetailPanel({ node, relationshipCount = 0, onClose }) {
  if (!node) return null;

  const properties = node.properties ?? {};
  const description = properties.description;
  const extraEntries = Object.entries(properties).filter(
    ([key, value]) => !HIDDEN_PROPS.has(key) && value !== "" && value != null,
  );

  return (
    <section className="detail-panel" data-testid="detail-panel" aria-label="Node details">
      <header className="detail-panel__header">
        <span
          className="detail-panel__badge"
          style={{ backgroundColor: nodeColor(node.type) }}
        >
          {node.type}
        </span>
        <h2 className="detail-panel__title">{node.label}</h2>
        <button
          type="button"
          className="detail-panel__close"
          onClick={onClose}
          aria-label="Close details"
        >
          ×
        </button>
      </header>

      {description ? (
        <p className="detail-panel__description">{description}</p>
      ) : (
        <p className="detail-panel__description detail-panel__description--empty">
          No description available.
        </p>
      )}

      {extraEntries.length > 0 && (
        <dl className="detail-panel__props">
          {extraEntries.map(([key, value]) => (
            <div className="detail-panel__prop" key={key}>
              <dt>{formatKey(key)}</dt>
              <dd>{String(value)}</dd>
            </div>
          ))}
        </dl>
      )}

      <p className="detail-panel__relationships">
        {relationshipCount} {relationshipCount === 1 ? "relationship" : "relationships"} in view
      </p>
    </section>
  );
}
