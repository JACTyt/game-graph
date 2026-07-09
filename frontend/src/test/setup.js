import "@testing-library/jest-dom";

// jsdom has no ResizeObserver; GraphCanvas uses it to keep cytoscape sized.
if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
