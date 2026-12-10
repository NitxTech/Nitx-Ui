import React, { useEffect, useMemo, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";

import AddContentModal from "../components/content-browser/components/AddContentModal";
import type {
  Asset,
  ContentBrowserApi,
  ContentItem,
  Folder,
} from "../components/content-browser/types";

interface StoryArgs {
  theme: "light" | "dark";
  dir: "ltr" | "rtl";
  singleSelect: boolean;
  /** What the assets request does. */
  response: "data" | "empty" | "error" | "slow";
}

const swatch = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 140"><rect width="160" height="140" fill="${color}"/><circle cx="118" cy="42" r="18" fill="#fff" opacity=".6"/><path d="M0 140 L55 70 L95 110 L120 88 L160 140Z" fill="#000" opacity=".25"/></svg>`,
  )}`;

const asset = (
  uuid: string,
  type: Asset["type"],
  name: string,
  day: number,
  extra: Partial<Asset> = {},
): Asset => ({
  uuid,
  type,
  name,
  is_ready: true,
  created_at: `2026-11-${String(day).padStart(2, "0")}T09:00:00Z`,
  ...extra,
});

const ROOT_FOLDERS: Folder[] = [
  { id: "f-campaigns", name: "Campaigns", assets_count: 3 },
  { id: "f-menus", name: "Menus and price lists for the winter season", assets_count: 0 },
];

const TREE: Record<string, { assets: Asset[]; folders: Folder[] }> = {
  root: {
    folders: ROOT_FOLDERS,
    assets: [
      asset("a1", "image", "Lobby welcome poster", 3, { image: { thumbnail_path: swatch("#2563eb") } }),
      asset("a2", "video", "Store opening reel", 12, { video: { thumbnail_path: swatch("#db2777") } }),
      asset("a3", "document", "Fire safety notice", 8, { document: { mime_type: "application/pdf" } }),
      asset("a4", "link", "Weather dashboard", 20, { link: {} }),
      asset("a5", "image", "A very long file name that has to truncate inside the card.png", 1, {
        image: { thumbnail_path: swatch("#059669") },
      }),
      asset("a6", "video", "Still processing clip", 22, { is_ready: false }),
      asset("a7", "image", "ملصق الترحيب", 15, { image: { thumbnail_path: swatch("#d97706") } }),
      asset("a8", "image", "Broken thumbnail", 5, { image: { thumbnail_path: "/missing-thumbnail.png" } }),
    ],
  },
  "f-campaigns": {
    folders: [{ id: "f-summer", name: "Summer", assets_count: 1 }],
    assets: [
      asset("c1", "image", "Campaign hero", 9, { image: { thumbnail_path: swatch("#7c3aed") } }),
      asset("c2", "image", "Campaign side banner", 10, { image: { thumbnail_path: swatch("#0891b2") } }),
    ],
  },
  "f-summer": {
    folders: [],
    assets: [asset("s1", "video", "Summer teaser", 18, { video: { thumbnail_path: swatch("#ea580c") } })],
  },
  "f-menus": { folders: [], assets: [] },
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const createApi = (response: StoryArgs["response"]): ContentBrowserApi => ({
  fetchAssets: async (folderId) => {
    await wait(response === "slow" ? 60000 : 250);
    if (response === "error") throw new Error("Storybook: assets request failed");
    if (response === "empty") return { assets: [], folders: [] };
    return TREE[folderId ?? "root"] ?? { assets: [], folders: [] };
  },
  fetchLayouts: async () => [{ uuid: "l1", name: "Two zones" }],
  fetchSequences: async () => [{ id: "q1", name: "Morning loop" }],
  fetchChannels: async () => [{ id: "ch1", name: "Reception", isPublished: true }],
  fetchApps: async () => [],
  fetchAppInstances: async () => [],
  fetchCanvasAssets: async () => [],
});

const AddContentStory = ({ theme, dir, singleSelect, response }: StoryArgs) => {
  const [open, setOpen] = useState(true);
  const [picked, setPicked] = useState<ContentItem[]>([]);
  const api = useMemo(() => createApi(response), [response]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.dir = dir;
    return () => {
      document.documentElement.classList.remove("dark");
      document.documentElement.dir = "ltr";
    };
  }, [theme, dir]);

  return (
    <div className="min-h-screen bg-white p-6 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <button
        type="button"
        className="rounded-xl bg-[#0000FF] px-4 py-2 text-sm font-semibold text-white"
        onClick={() => setOpen(true)}
      >
        Add content
      </button>
      <p data-testid="picked" className="mt-4 text-sm">
        {picked.map((item) => item.name).join(", ")}
      </p>
      <AddContentModal
        open={open}
        onClose={() => setOpen(false)}
        onSelect={setPicked}
        api={api}
        spaceUuid="storybook-space"
        singleSelect={singleSelect}
        onUploadClick={() => undefined}
      />
    </div>
  );
};

const meta: Meta<StoryArgs> = {
  title: "ContentBrowser/AddContentModal",
  render: (args) => <AddContentStory {...args} />,
  parameters: { layout: "fullscreen" },
  args: { theme: "light", dir: "ltr", singleSelect: false, response: "data" },
  argTypes: {
    theme: { control: "inline-radio", options: ["light", "dark"] },
    dir: { control: "inline-radio", options: ["ltr", "rtl"] },
    response: { control: "inline-radio", options: ["data", "empty", "error", "slow"] },
  },
};

export default meta;

type Story = StoryObj<StoryArgs>;

export const Light: Story = {};
export const Dark: Story = { args: { theme: "dark" } };
export const RightToLeft: Story = { args: { dir: "rtl" } };
export const SingleSelect: Story = { args: { singleSelect: true } };
export const Loading: Story = { args: { response: "slow" } };
export const Empty: Story = { args: { response: "empty" } };
export const LoadError: Story = { args: { response: "error" } };
