import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Timeline replay state. `year` is the current play head; playing steps it one
 * year at a time from min to max. Scrubbing or pausing stops playback. When
 * there are no dated nodes (min/max null) it is inert.
 */
export function useReplay({ min, max, stepMs = 650 }) {
  const [year, setYear] = useState(max);
  const [playing, setPlaying] = useState(false);
  const timer = useRef(null);
  const prevMax = useRef(max);

  const clearTimer = useCallback(() => {
    if (timer.current) {
      clearInterval(timer.current);
      timer.current = null;
    }
  }, []);

  // Keep the head inside the current extent when the graph (and thus min/max)
  // changes. If it was parked at the old end, follow the end so newly-added
  // (later) nodes stay visible; otherwise preserve the scrubbed position.
  useEffect(() => {
    setYear((y) => {
      const wasParked = prevMax.current == null || y == null || y >= prevMax.current;
      prevMax.current = max;
      if (min == null || max == null) return max;
      if (wasParked) return max;
      return Math.min(max, Math.max(min, y));
    });
  }, [min, max]);

  const pause = useCallback(() => {
    clearTimer();
    setPlaying(false);
  }, [clearTimer]);

  // Resume from the current position; if parked at (or past) the end, start over.
  const play = useCallback(() => {
    if (min == null || max == null || max <= min) return;
    clearTimer();
    setYear((y) => (y == null || y >= max ? min : y));
    setPlaying(true);
  }, [min, max, clearTimer]);

  // Always start the simulation from the very beginning.
  const restart = useCallback(() => {
    if (min == null || max == null || max <= min) return;
    clearTimer();
    setYear(min);
    setPlaying(true);
  }, [min, max, clearTimer]);

  const setYearManually = useCallback(
    (value) => {
      clearTimer();
      setPlaying(false);
      if (min == null || max == null) return;
      setYear(Math.min(max, Math.max(min, value)));
    },
    [min, max, clearTimer],
  );

  const toggle = useCallback(() => {
    if (playing) pause();
    else play();
  }, [playing, play, pause]);

  useEffect(() => {
    if (!playing) return undefined;
    timer.current = setInterval(() => {
      setYear((y) => {
        const next = (y ?? min) + 1;
        return next >= max ? max : next;
      });
    }, stepMs);
    return clearTimer;
  }, [playing, min, max, stepMs, clearTimer]);

  // Stop once the head reaches the end.
  useEffect(() => {
    if (playing && max != null && year != null && year >= max) pause();
  }, [playing, year, max, pause]);

  return { year, playing, min, max, play, pause, toggle, restart, setYear: setYearManually };
}
