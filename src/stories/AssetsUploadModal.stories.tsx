import React, { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { AssetsProvider } from "../components/assets/context";
import { AssetsUploadModal } from "../components/assets/components/modals/UploadModal";
import { storybookAssetsApi } from "./storybook-assets-api";

const queryClient = new QueryClient();

interface StoryArgs {
  theme: "light" | "dark";
  dir: "ltr" | "rtl";
  /** A tus endpoint. Point it at a local tus server to see real transfers. */
  endpoint: string;
  /** An Uppy Companion URL. Leave empty to hide Google Drive and Dropbox. */
  companionUrl: string;
}

const UploadModalStory = ({ theme, dir, endpoint, companionUrl }: StoryArgs) => {
  const [open, setOpen] = useState(true);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.dir = dir;
    return () => {
      document.documentElement.classList.remove("dark");
      document.documentElement.dir = "ltr";
    };
  }, [theme, dir]);

  return (
    <QueryClientProvider client={queryClient}>
      <AssetsProvider
        api={storybookAssetsApi}
        spaceUuid="storybook-space"
        upload={{
          endpoint,
          companionUrl: companionUrl || undefined,
          getAccessToken: () => "storybook-token",
        }}
      >
        <div className="min-h-screen bg-white p-6 dark:bg-zinc-950">
          <button
            type="button"
            className="rounded-xl bg-[#0000FF] px-4 py-2 text-sm font-semibold text-white"
            onClick={() => setOpen(true)}
          >
            Upload
          </button>
          <AssetsUploadModal open={open} onClose={() => setOpen(false)} />
        </div>
      </AssetsProvider>
    </QueryClientProvider>
  );
};

const meta: Meta<StoryArgs> = {
  title: "Assets/UploadModal",
  render: (args) => <UploadModalStory {...args} />,
  args: {
    theme: "light",
    dir: "ltr",
    endpoint: "http://localhost:1080/files/",
    companionUrl: "http://localhost:3020",
  },
  argTypes: {
    theme: { control: "inline-radio", options: ["light", "dark"] },
    dir: { control: "inline-radio", options: ["ltr", "rtl"] },
  },
  parameters: { layout: "fullscreen" },
};

export default meta;

type Story = StoryObj<StoryArgs>;

export const Light: Story = {};
export const Dark: Story = { args: { theme: "dark" } };
export const RightToLeft: Story = { args: { dir: "rtl" } };
export const DeviceOnly: Story = { args: { companionUrl: "" } };
