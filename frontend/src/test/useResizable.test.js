import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { clampSize, useResizable } from "../hooks/useResizable.js";

describe("clampSize", () => {
  it("returns the value when inside the range", () => {
    expect(clampSize(150, 100, 200)).toBe(150);
  });

  it("clamps to the minimum", () => {
    expect(clampSize(40, 100, 200)).toBe(100);
  });

  it("clamps to the maximum", () => {
    expect(clampSize(500, 100, 200)).toBe(200);
  });
});

describe("useResizable", () => {
  const move = (result, props) => ({
    onPointerDown: (e) => act(() => result.current.handleProps.onPointerDown(e)),
    onPointerMove: (e) => act(() => result.current.handleProps.onPointerMove(e)),
    ...props,
  });

  it("grows the size as the pointer moves along the axis", () => {
    const { result } = renderHook(() =>
      useResizable({ axis: "x", initial: 200, min: 120, max: 400 }),
    );
    const h = move(result);
    h.onPointerDown({ clientX: 0, pointerId: 1, preventDefault() {}, currentTarget: {} });
    h.onPointerMove({ clientX: 60, pointerId: 1, currentTarget: {} });
    expect(result.current.size).toBe(260);
  });

  it("inverts the delta when inverted is set", () => {
    const { result } = renderHook(() =>
      useResizable({ axis: "y", inverted: true, initial: 200, min: 80, max: 500 }),
    );
    const h = move(result);
    h.onPointerDown({ clientY: 300, pointerId: 1, preventDefault() {}, currentTarget: {} });
    h.onPointerMove({ clientY: 250, pointerId: 1, currentTarget: {} }); // dragged up 50
    expect(result.current.size).toBe(250);
  });

  it("clamps to the configured bounds while dragging", () => {
    const { result } = renderHook(() =>
      useResizable({ axis: "x", initial: 200, min: 120, max: 300 }),
    );
    const h = move(result);
    h.onPointerDown({ clientX: 0, pointerId: 1, preventDefault() {}, currentTarget: {} });
    h.onPointerMove({ clientX: 500, pointerId: 1, currentTarget: {} });
    expect(result.current.size).toBe(300);
  });
});
