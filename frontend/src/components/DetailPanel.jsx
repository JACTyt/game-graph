import { ExternalLink, X } from "lucide-react";
import { nodeColor } from "../graph/style.js";

const HIDDEN_PROPS = new Set(["description", "wikipedia"]);

function formatKey(key) {
  return key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function DetailPanel({
  node,
  relationshipCount = 0,
  onClose,
  enrichment,
  loading,
  onExpand,
  expanding,
  expandNote,
}) {
  if (!node) return null;

  const properties = node.properties ?? {};
  const localDescription = properties.description;
  const enriched = enrichment?.found ? enrichment : null;
  const description = enriched?.extract || localDescription;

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
          className="detail-panel__close icon-button"
          onClick={onClose}
          aria-label="Close details"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </header>

      <div className="detail-panel__body">
        {enriched?.thumbnail && (
          <img
            className="detail-panel__thumb"
            src={enriched.thumbnail}
            alt={node.label}
            loading="lazy"
          />
        )}
        <div className="detail-panel__text">
          {description ? (
            <p className="detail-panel__description">{description}</p>
          ) : (
            <p className="detail-panel__description detail-panel__description--empty">
              No description available.
            </p>
          )}
          {loading && <p className="detail-panel__loading">Enriching from Wikipedia…</p>}
          {enriched?.url && (
            <p className="detail-panel__source">
              <a href={enriched.url} target="_blank" rel="noreferrer noopener">
                <ExternalLink size={13} aria-hidden="true" />
                Read more on Wikipedia
              </a>
            </p>
          )}
        </div>
      </div>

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

      <div className="detail-panel__footer">
        <p className="detail-panel__relationships">
          {relationshipCount} {relationshipCount === 1 ? "relationship" : "relationships"} in view
        </p>
        {onExpand && (
          <div className="detail-panel__actions">
            <button
              type="button"
              className="detail-panel__expand"
              onClick={onExpand}
              disabled={expanding}
            >
              {expanding ? "Expanding…" : "Expand from Wikidata"}
            </button>
            {expandNote && <span className="detail-panel__note">{expandNote}</span>}
          </div>
        )}
      </div>
    </section>
  );
}
