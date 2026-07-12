import { Pause, Play, RotateCcw, ToggleLeft, ToggleRight } from "lucide-react";
import { useRef, useState } from "react";

/** Position of marker `index` of `count` within a hover-fanned arc. */
function fanOffset(index, count) {
  if (count <= 1) return { x: 0, y: 0 };
  const spread = Math.min(120, 26 * (count - 1)); // total arc degrees
  const deg = -spread / 2 + (spread * index) / (count - 1);
  const rad = (deg * Math.PI) / 180;
  const r = 22;
  return { x: r * Math.sin(rad), y: -r * Math.cos(rad) };
}

/** Group markers that share a year so they can fan out on hover. */
function clusterByYear(markers) {
  const byYear = new Map();
  const clusters = [];
  for (const marker of markers) {
    let cluster = byYear.get(marker.year);
    if (!cluster) {
      cluster = { year: marker.year, markers: [] };
      byYear.set(marker.year, cluster);
      clusters.push(cluster);
    }
    cluster.markers.push(marker);
  }
  return clusters;
}

export function TimelineBar({
  min,
  max,
  year,
  playing,
  enabled = true,
  onToggleEnabled,
  onToggle,
  onRestart,
  onScrub,
  markers,
  onSelectMarker,
}) {
  const trackRef = useRef(null);
  const [openYear, setOpenYear] = useState(null);
  const span = max != null && min != null ? max - min : 0;
  const canReplay = span > 0;
  const active = canReplay && enabled;
  const clusters = clusterByYear(markers);

  const pct = (y) => (canReplay ? ((y - min) / span) * 100 : 0);

  const ticks = [];
  if (canReplay) {
    for (let y = Math.ceil(min / 10) * 10; y <= max; y += 10) ticks.push(y);
  }

  function scrubFromEvent(event) {
    if (!active || !trackRef.current) return;
    const rect = trackRef.current.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    onScrub(Math.round(min + ratio * span));
  }

  function onKeyDown(event) {
    if (!active) return;
    const current = year ?? max;
    const keys = {
      ArrowLeft: current - 1,
      ArrowRight: current + 1,
      Home: min,
      End: max,
    };
    if (event.key in keys) {
      onScrub(keys[event.key]);
      event.preventDefault();
    }
  }

  return (
    <div
      className={`timeline${enabled ? "" : " is-off"}${playing ? " is-playing" : ""}`}
      role="group"
      aria-label="Timeline replay"
    >
      <button
        type="button"
        className="timeline__switch"
        onClick={() => onToggleEnabled(!enabled)}
        aria-pressed={enabled}
        aria-label={enabled ? "Turn timeline off" : "Turn timeline on"}
        title={
          enabled
            ? "Timeline on — graph shows up to the selected year"
            : "Timeline off — graph shows everything (year kept)"
        }
      >
        {enabled ? (
          <ToggleRight size={22} aria-hidden="true" />
        ) : (
          <ToggleLeft size={22} aria-hidden="true" />
        )}
      </button>

      <button
        type="button"
        className="timeline__play"
        onClick={onToggle}
        disabled={!active}
        aria-label={playing ? "Pause replay" : "Play replay"}
      >
        {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
      </button>

      <button
        type="button"
        className="timeline__restart"
        onClick={onRestart}
        disabled={!active}
        aria-label="Restart from beginning"
        title="Restart from beginning"
      >
        <RotateCcw size={14} aria-hidden="true" />
      </button>

      <span className="timeline__year">{year ?? "—"}</span>

      <div
        className="timeline__track"
        ref={trackRef}
        onPointerDown={scrubFromEvent}
        onKeyDown={onKeyDown}
        tabIndex={active ? 0 : -1}
        role="slider"
        aria-label="Year"
        aria-valuemin={min ?? undefined}
        aria-valuemax={max ?? undefined}
        aria-valuenow={year ?? undefined}
      >
        <div className="timeline__axis" />
        {canReplay && <div className="timeline__played" style={{ width: `${pct(year)}%` }} />}
        {ticks.map((y) => (
          <span key={y} className="timeline__tick" style={{ left: `${pct(y)}%` }}>
            {y}
          </span>
        ))}
        {clusters.map((cluster) => {
          const open = openYear === cluster.year;
          const many = cluster.markers.length > 1;
          return (
            <div
              key={cluster.year}
              className={`timeline__cluster${many ? " is-multi" : ""}${open ? " is-open" : ""}`}
              style={{ left: `${pct(cluster.year)}%` }}
              onMouseEnter={() => many && setOpenYear(cluster.year)}
              onMouseLeave={() => setOpenYear((y) => (y === cluster.year ? null : y))}
            >
              {cluster.markers.map((m, i) => {
                const { x, y } = open ? fanOffset(i, cluster.markers.length) : { x: 0, y: 0 };
                return (
                  <button
                    type="button"
                    key={m.id}
                    className={`timeline__marker${m.year <= year ? " is-active" : ""}`}
                    style={{
                      backgroundColor: m.color,
                      transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`,
                      zIndex: open ? 20 + i : 1,
                    }}
                    title={`${m.label} · ${m.year}`}
                    aria-label={`${m.label}, ${m.year}`}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => {
                      onSelectMarker(m.id);
                      if (active) onScrub(m.year); // jump the playhead to this year
                    }}
                  />
                );
              })}
              {many && !open && (
                <span className="timeline__cluster-count" aria-hidden="true">
                  {cluster.markers.length}
                </span>
              )}
            </div>
          );
        })}
        {canReplay && <div className="timeline__head" style={{ left: `${pct(year)}%` }} />}
      </div>

      <span className="timeline__range">
        {min ?? "—"}–{max ?? "—"}
      </span>
    </div>
  );
}
