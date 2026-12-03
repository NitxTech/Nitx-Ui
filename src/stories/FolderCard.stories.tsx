import React, { useEffect } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import FolderCard, {
  FolderCardSkeleton,
} from "../components/assets/components/FolderCard";
import { AssetCardSkeleton } from "../components/assets/components/AssetCard";
import { AssetsProvider } from "../components/assets/context";
import { storybookAssetsApi } from "./storybook-assets-api";
import { useAssetsStore } from "../components/assets/hooks/use-assets-store";
import type { Folder } from "../components/assets/types";

/**
 * The folder card from the Nitx Drive "Folder Card" component (Figma
 * Nitx Drive (Copy), 3428:239). Hover, focus it with Tab, or open its menu to
 * see it open: the file badges rise out, the front leans and a line of light
 * crosses it.
 */

const folder: Folder = {
  id: "folder-1",
  name: "Brand Assets",
  assets_count: 24,
  created_at: "2026-11-20T10:00:00Z",
} as unknown as Folder;

const longFolder: Folder = {
  ...folder,
  id: "folder-2",
  name: "Q4 launch campaign with a very long folder name that has to truncate",
  assets_count: 1,
} as unknown as Folder;

const meta: Meta<typeof FolderCard> = {
  title: "Assets/FolderCard",
  component: FolderCard,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  decorators: [
    (Story) => (
      <AssetsProvider spaceUuid="storybook-space" api={storybookAssetsApi}>
        <div className="w-[246px] p-6 bg-background">
          <Story />
        </div>
      </AssetsProvider>
    ),
  ],
  args: {
    data: folder,
    viewType: "grid",
    onMove: () => {},
    onDownload: () => {},
    onDelete: () => {},
    onRename: () => {},
  },
};

export default meta;
type Story = StoryObj<typeof FolderCard>;

export const Grid: Story = {};

export const LongName: Story = { args: { data: longFolder } };

export const Selectable: Story = { args: { allowSelect: true } };

export const Selected: Story = { args: { allowSelect: true, selected: true } };

export const DropTarget: Story = { args: { isDropTarget: true } };

/** The rename field, as "Rename" in the menu opens it. */
export const Renaming: Story = {
  render: (args) => {
    const Renaming = () => {
      const setRenamingItemId = useAssetsStore((s) => s.setRenamingItemId);
      useEffect(() => {
        setRenamingItemId(args.data.id);
        return () => setRenamingItemId(null);
      }, [setRenamingItemId]);
      return <FolderCard {...args} />;
    };
    return <Renaming />;
  },
};

export const ListRow: Story = {
  args: { viewType: "list" },
  decorators: [
    (Story) => (
      <div className="w-[640px]">
        <Story />
      </div>
    ),
  ],
};

export const Dark: Story = {
  decorators: [
    (Story) => (
      <div className="dark rounded-2xl bg-zinc-950 p-6">
        <Story />
      </div>
    ),
  ],
};

/** The first load: one row of folders, then asset tiles, with the light. */
export const LoadingPlaceholders: Story = {
  render: () => (
    <div className="grid w-[1040px] gap-6">
      <div className="grid grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <FolderCardSkeleton key={i} index={i} />
        ))}
      </div>
      <div className="grid grid-cols-4 gap-3">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <AssetCardSkeleton key={i} index={i} viewType="grid" />
        ))}
      </div>
    </div>
  ),
};
