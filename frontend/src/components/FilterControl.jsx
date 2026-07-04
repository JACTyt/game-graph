export function FilterControl({ types, active, onToggle }) {
  return (
    <div className="filter-control">
      {types.map((type) => (
        <label key={type}>
          <input
            type="checkbox"
            checked={active.includes(type)}
            onChange={() => onToggle(type)}
            aria-label={type}
          />
          {type}
        </label>
      ))}
    </div>
  );
}
