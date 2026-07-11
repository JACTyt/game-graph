import { Search } from "lucide-react";
import { useState } from "react";

export function SearchBar({ onSearch }) {
  const [query, setQuery] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    const trimmed = query.trim();
    if (trimmed) onSearch(trimmed);
  }

  return (
    <form onSubmit={handleSubmit} className="search-bar">
      <input
        type="text"
        placeholder="Search nodes…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search nodes"
      />
      <button type="submit" className="icon-button" aria-label="Search">
        <Search size={16} aria-hidden="true" />
      </button>
    </form>
  );
}
