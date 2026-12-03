import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

/**
 * Browser APIs jsdom leaves out that Radix and the drawer dialog use.
 * `setViewportWidth` picks which side of DrawerDialog's 1140px breakpoint
 * (desktop dialog or mobile drawer) a test renders.
 */
let viewportWidth = 1280;

export function setViewportWidth(width: number) {
  viewportWidth = width;
}

const matchesQuery = (query: string) => {
  const min = query.match(/min-width:\s*(\d+)px/);
  const max = query.match(/max-width:\s*(\d+)px/);
  if (min && viewportWidth < Number(min[1])) return false;
  if (max && viewportWidth > Number(max[1])) return false;
  return Boolean(min || max);
};

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: matchesQuery(query),
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;

const elementProto = Element.prototype as unknown as Record<string, unknown>;
elementProto.hasPointerCapture ??= () => false;
elementProto.setPointerCapture ??= () => {};
elementProto.releasePointerCapture ??= () => {};
elementProto.scrollIntoView ??= () => {};

afterEach(() => {
  cleanup();
  setViewportWidth(1280);
  document.body.removeAttribute("style");
});
