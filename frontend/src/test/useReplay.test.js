import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useReplay } from "../hooks/useReplay.js";

describe("useReplay", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("starts parked at the max year", () => {
    const { result } = renderHook(() => useReplay({ min: 1993, max: 2013 }));
    expect(result.current.year).toBe(2013);
    expect(result.current.playing).toBe(false);
  });

  it("rewinds to min on play and steps forward", () => {
    const { result } = renderHook(() => useReplay({ min: 1993, max: 1996, stepMs: 100 }));
    act(() => result.current.play());
    expect(result.current.year).toBe(1993);
    expect(result.current.playing).toBe(true);

    act(() => vi.advanceTimersByTime(100));
    expect(result.current.year).toBe(1994);
    act(() => vi.advanceTimersByTime(200));
    expect(result.current.year).toBe(1996);
  });

  it("resumes from the paused position instead of restarting", () => {
    const { result } = renderHook(() => useReplay({ min: 1993, max: 2000, stepMs: 100 }));
    act(() => result.current.play()); // starts at 1993
    act(() => vi.advanceTimersByTime(200)); // -> 1995
    act(() => result.current.pause());
    expect(result.current.year).toBe(1995);

    act(() => result.current.play()); // resume, not rewind
    expect(result.current.year).toBe(1995);
    act(() => vi.advanceTimersByTime(100));
    expect(result.current.year).toBe(1996);
  });

  it("restart() always starts over from the beginning", () => {
    const { result } = renderHook(() => useReplay({ min: 1993, max: 2000, stepMs: 100 }));
    act(() => result.current.setYear(1998));
    act(() => result.current.restart());
    expect(result.current.year).toBe(1993);
    expect(result.current.playing).toBe(true);
  });

  it("play() restarts when parked at the end", () => {
    const { result } = renderHook(() => useReplay({ min: 1993, max: 2000 }));
    expect(result.current.year).toBe(2000); // parked at end
    act(() => result.current.play());
    expect(result.current.year).toBe(1993);
  });

  it("stops when it reaches the end", () => {
    const { result } = renderHook(() => useReplay({ min: 2000, max: 2002, stepMs: 100 }));
    act(() => result.current.play());
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.year).toBe(2002);
    expect(result.current.playing).toBe(false);
  });

  it("scrubbing sets the year and stops playback, clamped to extent", () => {
    const { result } = renderHook(() => useReplay({ min: 1993, max: 2013 }));
    act(() => result.current.play());
    act(() => result.current.setYear(2005));
    expect(result.current.year).toBe(2005);
    expect(result.current.playing).toBe(false);

    act(() => result.current.setYear(9999));
    expect(result.current.year).toBe(2013);
  });

  it("follows the end when the graph grows while parked", () => {
    const { result, rerender } = renderHook(({ min, max }) => useReplay({ min, max }), {
      initialProps: { min: 1993, max: 2013 },
    });
    expect(result.current.year).toBe(2013); // parked at end
    rerender({ min: 1993, max: 2020 }); // expansion added a newer node
    expect(result.current.year).toBe(2020);
  });

  it("keeps a scrubbed position when the graph grows", () => {
    const { result, rerender } = renderHook(({ min, max }) => useReplay({ min, max }), {
      initialProps: { min: 1993, max: 2013 },
    });
    act(() => result.current.setYear(2004));
    rerender({ min: 1993, max: 2020 });
    expect(result.current.year).toBe(2004);
  });

  it("is inert when there are no dated nodes", () => {
    const { result } = renderHook(() => useReplay({ min: null, max: null }));
    act(() => result.current.play());
    expect(result.current.playing).toBe(false);
  });
});
