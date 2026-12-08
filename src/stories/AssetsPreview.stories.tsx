import React from "react";
import type { Meta, StoryObj } from "@storybook/react";
import AssetsPreview from "../components/assets/components/AssetsPreview";
import { AssetsProvider } from "../components/assets/context";
import { storybookAssetsApi } from "./storybook-assets-api";
import type { Asset } from "../components/assets/types";

/**
 * A PNG drawn in the browser: a black mark, a see-through ring and a band
 * that fades from solid to clear, all on a transparent background. On the
 * preview's dark backdrop the black mark only shows thanks to the
 * checkerboard behind the picture.
 */
const drawTransparentPng = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 400;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.fillStyle = "#000";
  ctx.beginPath();
  ctx.roundRect(60, 60, 200, 200, 40);
  ctx.fill();
  ctx.lineWidth = 36;
  ctx.strokeStyle = "rgba(0, 0, 255, 0.5)";
  ctx.beginPath();
  ctx.arc(440, 160, 100, 0, Math.PI * 2);
  ctx.stroke();
  const fade = ctx.createLinearGradient(60, 0, 580, 0);
  fade.addColorStop(0, "rgba(0, 0, 255, 1)");
  fade.addColorStop(1, "rgba(0, 0, 255, 0)");
  ctx.fillStyle = fade;
  ctx.fillRect(60, 300, 520, 50);
  return canvas.toDataURL("image/png");
};

/** The same size, fully opaque: no checkerboard may show around it. */
const drawOpaquePng = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 400;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.fillStyle = "#1f2937";
  ctx.fillRect(0, 0, 900, 400);
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(450, 200, 120, 0, Math.PI * 2);
  ctx.fill();
  return canvas.toDataURL("image/png");
};

const now = "2026-12-08T10:00:00Z";
const picture = (uuid: string, name: string, src: string): Asset =>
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
      compressed_path: src,
      thumbnail_path: src,
      size: "48 KB",
      created_at: now,
      updated_at: now,
    },
  }) as Asset;

const video: Asset = {
  id: "clip",
  uuid: "clip",
  name: "Flower clip",
  type: "video",
  is_ready: true,
  folder_id: null,
  created_at: now,
  updated_at: now,
  video: {
    uuid: "clip",
    mime_type: "video/mp4",
    duration: 5,
    compressed_path:
      "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
    size: "1 MB",
    created_at: now,
    updated_at: now,
  },
};

/** Holds the preview's own state, the way AssetsBrowser does. */
const PreviewDemo = ({ startAt }: { startAt: number }) => {
  const files = React.useMemo(
    () => [
      picture("transparent", "Transparent logo.png", drawTransparentPng()),
      picture("opaque", "Opaque banner.png", drawOpaquePng()),
      video,
    ],
    []
  );
  const [index, setIndex] = React.useState(startAt);
  const [open, setOpen] = React.useState(true);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)}>
        Open the preview
      </button>
    );
  }
  return (
    <AssetsPreview
      previewAsset={files[index]}
      previewIndex={index}
      filteredAssets={files}
      setPreviewAsset={(asset) => {
        if (!asset) setOpen(false);
      }}
      setPreviewIndex={setIndex}
      handlePreviewNavigation={(direction) =>
        setIndex((current) =>
          direction === "next"
            ? Math.min(files.length - 1, current + 1)
            : Math.max(0, current - 1)
        )
      }
    />
  );
};

const meta: Meta<typeof PreviewDemo> = {
  title: "Assets/AssetsPreview",
  component: PreviewDemo,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <AssetsProvider spaceUuid="storybook-space" api={storybookAssetsApi}>
        <Story />
      </AssetsProvider>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof PreviewDemo>;

/** Transparent and see-through pixels show a white and light gray checkerboard. */
export const TransparentPicture: Story = { args: { startAt: 0 } };

/** An opaque picture looks as usual, with nothing around its edges. */
export const OpaquePicture: Story = { args: { startAt: 1 } };

/** Videos have no checkerboard. */
export const Video: Story = { args: { startAt: 2 } };

/** Turns dark mode on for the page while the story shows. */
const DarkMode = ({ children }: { children: React.ReactNode }) => {
  React.useEffect(() => {
    document.documentElement.classList.add("dark");
    return () => document.documentElement.classList.remove("dark");
  }, []);
  return <>{children}</>;
};

/** The same checkerboard in dark mode. */
export const TransparentPictureDark: Story = {
  args: { startAt: 0 },
  decorators: [
    (Story) => (
      <DarkMode>
        <Story />
      </DarkMode>
    ),
  ],
};
