import { Search } from "lucide-react";
import { useState } from "react";

/**
 * Search box that queries Wikidata and shows a ranked dropdown of matches to
 * disambiguate. `onSearch(query)` returns the candidate list; `onPick(candidate)`
 * adds the chosen one to the graph.
 */
export function SearchBar({ onSearch, onPick }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null); // null = no active search
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setLoading(true);
    setResults(null);
    const candidates = await onSearch(trimmed);
    setLoading(false);
    setResults(candidates ?? []);
  }

  function choose(candidate) {
    onPick(candidate);
    setResults(null);
  }

  return (
    <div className="search-bar-wrap" onKeyDown={(e) => e.key === "Escape" && setResults(null)}>
      <form onSubmit={handleSubmit} className="search-bar">
        <input
          type="text"
          placeholder="Search anything…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search"
        />
        <button type="submit" className="icon-button" aria-label="Search">
          <Search size={16} aria-hidden="true" />
        </button>
      </form>

      {(loading || results != null) && (
        <ul className="search-results" role="listbox" aria-label="Search results">
          {loading && <li className="search-results__msg">Searching…</li>}
          {!loading && results != null && results.length === 0 && (
            <li className="search-results__msg">No matches.</li>
          )}
          {!loading &&
            results?.map((c) => (
              <li key={c.id}>
                <button type="button" className="search-result" onClick={() => choose(c)}>
                  <span className="search-result__top">
                    <span className="search-result__label">{c.label}</span>
                    <span className="search-result__meta">
                      {c.type}
                      {c.year ? ` · ${c.year}` : ""}
                    </span>
                  </span>
                  {c.description && (
                    <span className="search-result__desc">{c.description}</span>
                  )}
                </button>
              </li>
            ))}
        </ul>
      )}
    </div>
  );
}
