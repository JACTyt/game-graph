import { useCallback, useRef, useState } from "react";

/** Clamp a size value into the [min, max] range. */
export function clampSize(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Drag-to-resize hook driven by pointer events.
 *
 * @param {object}  opts
 * @param {"x"|"y"} opts.axis       which pointer axis the drag follows
 * @param {boolean} [opts.inverted] when true, dragging toward the origin grows
 *                                  the size (e.g. a handle on the top edge of a
 *                                  bottom panel that grows upward)
 * @param {number}  opts.initial    starting size in pixels
 * @param {number}  opts.min        minimum size in pixels
 * @param {number}  opts.max        maximum size in pixels
 * @returns {{ size:number, setSize:Function, handleProps:object }}
 */
export function useResizable({ axis, inverted = false, initial, min, max }) {
  const [size, setSize] = useState(initial);
  const dragRef = useRef(null);

  const onPointerDown = useCallback(
    (event) => {
      event.preventDefault();
      event.currentTarget.setPointerCapture?.(event.pointerId);
      dragRef.current = {
        origin: axis === "x" ? event.clientX : event.clientY,
        startSize: size,
      };
    },
    [axis, size],
  );

  const onPointerMove = useCallback(
    (event) => {
      const drag = dragRef.current;
      if (!drag) return;
      const position = axis === "x" ? event.clientX : event.clientY;
      const delta = (position - drag.origin) * (inverted ? -1 : 1);
      setSize(clampSize(drag.startSize + delta, min, max));
    },
    [axis, inverted, min, max],
  );

  const onPointerUp = useCallback((event) => {
    dragRef.current = null;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
  }, []);

  return {
    size,
    setSize,
    handleProps: { onPointerDown, onPointerMove, onPointerUp },
  };
}
