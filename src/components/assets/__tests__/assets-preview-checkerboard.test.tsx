import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

import AssetsPreview from "../components/AssetsPreview";
import { AssetsProvider } from "../context";
import { fitPicture } from "../lib/fit-picture";
import type { Asset, AssetsApi } from "../types";

const api = {} as AssetsApi;
const now = "2026-12-08T10:00:00Z";

const picture = (uuid: string, name: string): Asset =>
  ({
    id: uuid,
    uuid,
    name,
    type: "image",
    is_ready: true,
    folder_id: null,
    created_at: now,
    updated_at: now,
    image: {
      uuid,
      mime_type: "image/png",
      compressed_path: `https://cdn.example.test/${uuid}.png`,
      size: "1 MB",
      created_at: now,
      updated_at: now,
    },
  }) as Asset;

const clip: Asset = {
  id: "v1",
  uuid: "v1",
  name: "Clip",
  type: "video",
  is_ready: true,
  folder_id: null,
  created_at: now,
  updated_at: now,
  video: {
    uuid: "v1",
    mime_type: "video/mp4",
    duration: 4,
    compressed_path: "https://cdn.example.test/v1.mp4",
    size: "2 MB",
    created_at: now,
    updated_at: now,
  },
};

const logo = picture("p1", "Logo");
const banner = picture("p2", "Banner");
const files = [logo, banner, clip];

// jsdom does no layout: this observer reports a 1000 x 600 stage at once.
const ROOM = { width: 1000, height: 600 };
const realObserver = globalThis.ResizeObserver;
class StageObserver {
  constructor(private callback: ResizeObserverCallback) {}
  observe(target: Element) {
    this.callback(
      [{ target, contentRect: ROOM } as unknown as ResizeObserverEntry],
      this as unknown as ResizeObserver
    );
  }
  unobserve() {}
  disconnect() {}
}
beforeEach(() => {
  globalThis.ResizeObserver =
    StageObserver as unknown as typeof ResizeObserver;
});
afterEach(() => {
  globalThis.ResizeObserver = realObserver;
});

const renderPreview = (index: number) => {
  const props = {
    previewIndex: index,
    filteredAssets: files,
    setPreviewAsset: () => {},
    setPreviewIndex: () => {},
    handlePreviewNavigation: () => {},
  };
  const view = render(
    <AssetsProvider api={api} spaceUuid="space">
      <AssetsPreview {...props} previewAsset={files[index]} />
    </AssetsProvider>
  );
  const show = (next: number) =>
    view.rerender(
      <AssetsProvider api={api} spaceUuid="space">
        <AssetsPreview
          {...props}
          previewIndex={next}
          previewAsset={files[next]}
        />
      </AssetsProvider>
    );
  return { ...view, show };
};

/** The big picture on the stage (the strip has its own small one). */
const stagePicture = (name: string) =>
  screen.getAllByRole("img", { name }).find((img) => !img.closest("button"))!;

const load = (img: HTMLElement, width: number, height: number) => {
  // React keeps the same <img> when the file changes, so redefine freely.
  Object.defineProperty(img, "naturalWidth", { value: width, configurable: true });
  Object.defineProperty(img, "naturalHeight", { value: height, configurable: true });
  fireEvent.load(img);
};

const hasCheckerboard = (element: Element) =>
  element.className.includes("conic-gradient");

describe("fitPicture", () => {
  it("never enlarges a small picture", () => {
    expect(fitPicture({ width: 200, height: 100 }, ROOM)).toEqual({
      width: 200,
      height: 100,
    });
  });

  it("shrinks a wide picture to the width and keeps its shape", () => {
    expect(fitPicture({ width: 4000, height: 1000 }, ROOM)).toEqual({
      width: 1000,
      height: 250,
    });
  });

  it("shrinks a tall picture to the height and keeps its shape", () => {
    expect(fitPicture({ width: 1000, height: 3000 }, ROOM)).toEqual({
      width: 200,
      height: 600,
    });
  });

  it("gives up when a size is unknown", () => {
    expect(fitPicture({ width: 0, height: 0 }, ROOM)).toBeNull();
    expect(fitPicture({ width: 10, height: 10 }, { width: 0, height: 0 })).toBeNull();
  });
});

describe("AssetsPreview checkerboard", () => {
  it("puts the checkerboard on the picture's own box, sized to its shape", () => {
    renderPreview(0);
    const img = stagePicture("Logo");
    expect(hasCheckerboard(img)).toBe(false);

    load(img, 2000, 1000);

    expect(hasCheckerboard(img)).toBe(true);
    expect(img.style.width).toBe("1000px");
    expect(img.style.height).toBe("500px");
    // No letterbox: the box is the picture, so nothing else to fit.
    expect(img.className).not.toContain("object-contain");
    // Only the picture carries it, not the stage around it.
    expect(hasCheckerboard(img.parentElement!)).toBe(false);
    for (const thumb of Array.from(
      document.querySelectorAll("[data-preview-thumb] img")
    )) {
      expect(hasCheckerboard(thumb)).toBe(false);
    }
  });

  it("scales the checkerboard with the picture when zooming", () => {
    renderPreview(0);
    const img = stagePicture("Logo");
    load(img, 400, 300);

    fireEvent.click(screen.getAllByRole("button", { name: "Zoom in" })[0]);

    expect(img.style.transform).toBe("scale(1.25)");
    expect(img.style.width).toBe("400px");
    expect(hasCheckerboard(img)).toBe(true);
  });

  it("measures the next file again instead of reusing the last one's size", () => {
    const { show } = renderPreview(0);
    load(stagePicture("Logo"), 2000, 1000);

    show(1);
    const next = stagePicture("Banner");
    expect(hasCheckerboard(next)).toBe(false);
    expect(next.style.width).toBe("");

    load(next, 300, 900);
    expect(next.style.width).toBe("200px");
    expect(next.style.height).toBe("600px");
    expect(hasCheckerboard(next)).toBe(true);
  });

  it("shows no checkerboard on a picture that fails to load", () => {
    renderPreview(0);
    const img = stagePicture("Logo");
    fireEvent.error(img);
    expect(hasCheckerboard(img)).toBe(false);
    expect(img.className).toContain("object-contain");
  });

  it("leaves a video as it was", () => {
    renderPreview(2);
    const video = document.querySelector("video");
    expect(video).not.toBeNull();
    expect(video!.querySelector("source")!.getAttribute("src")).toBe(
      "https://cdn.example.test/v1.mp4"
    );
    expect(document.querySelector('[class*="conic-gradient"]')).toBeNull();
  });
});
