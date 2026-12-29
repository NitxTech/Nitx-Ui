import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { AssetsProvider } from "../context";
import { AssetsUploadModal } from "../components/modals/UploadModal";
import { createAssetUploader } from "../lib/create-asset-uploader";
import ContentBrowserUploadModal from "../../content-browser/components/UploadModal";
import { storybookAssetsApi } from "../../../stories/storybook-assets-api";

const messages = {
  fileUploadedSuccessfully: "uploaded",
  filesWillAppear: "soon",
  pleaseTryAgain: "again",
  processingUploads: "processing",
  uploadFailed: "failed",
};

const uploaderWith = (companionUrl: string | undefined) =>
  createAssetUploader({
    accessToken: "token",
    companionUrl,
    messages,
    onClose: () => {},
    onUploadComplete: () => {},
    spaceUuid: "space-1",
    uploadEndpoint: "https://api.example.test/api/tus",
  });

describe("upload without a Companion URL", () => {
  it("the asset uploader leaves Google Drive and Dropbox out when there is no Companion URL", () => {
    for (const companionUrl of ["", undefined]) {
      const uppy = uploaderWith(companionUrl);
      expect(uppy.getPlugin("Dropbox")).toBeUndefined();
      expect(uppy.getPlugin("GoogleDrive")).toBeUndefined();
      expect(uppy.getPlugin("Tus")).toBeDefined();
      uppy.destroy();
    }
  });

  it("the asset uploader keeps Google Drive and Dropbox with a real Companion URL", () => {
    const uppy = uploaderWith("https://uppy.dev.nitx.app");
    expect(uppy.getPlugin("Dropbox")).toBeDefined();
    expect(uppy.getPlugin("GoogleDrive")).toBeDefined();
    expect(uppy.getPlugin("Tus")).toBeDefined();
    uppy.destroy();
  });

  const renderAssetsUpload = (companionUrl: string) =>
    render(
      <QueryClientProvider client={new QueryClient()}>
        <AssetsProvider
          api={storybookAssetsApi}
          spaceUuid="space-1"
          upload={{
            endpoint: "https://api.example.test/api/tus",
            companionUrl,
            getAccessToken: () => "token",
          }}
        >
          <AssetsUploadModal open onClose={() => {}} />
        </AssetsProvider>
      </QueryClientProvider>,
    );

  // With only the device left, the source tabs hide and the drop area shows.
  it("the Assets upload window opens on the device drop area when the Companion URL is empty", async () => {
    renderAssetsUpload("");
    expect(await screen.findByText("Upload Files")).toBeTruthy();
    expect(screen.getByText("Drag and drop files here")).toBeTruthy();
    expect(screen.getByText("Browse files")).toBeTruthy();
    expect(screen.queryByText("My device")).toBeNull();
    expect(screen.queryByText("Google Drive")).toBeNull();
    expect(screen.queryByText("Dropbox")).toBeNull();
  });

  it("the Assets upload window offers Google Drive and Dropbox with a real Companion URL", async () => {
    renderAssetsUpload("https://uppy.dev.nitx.app");
    expect(await screen.findByText("Upload Files")).toBeTruthy();
    expect(screen.getByText("My device")).toBeTruthy();
    expect(screen.getByText("Google Drive")).toBeTruthy();
    expect(screen.getByText("Dropbox")).toBeTruthy();
  });

  it("the content browser's upload window opens when the Companion URL is empty", async () => {
    const onError = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <ContentBrowserUploadModal
        open
        onClose={() => {}}
        uploadEndpoint="https://api.example.test/api/tus"
        accessToken="token"
        spaceUuid="space-1"
        companionUrl=""
      />,
    );
    expect(await screen.findByText("Upload Files")).toBeTruthy();
    expect(screen.queryByText("Dropbox")).toBeNull();
    expect(screen.queryByText("Google Drive")).toBeNull();
    expect(onError.mock.calls.flat().join(" ")).not.toMatch(/Invalid URL/);
    onError.mockRestore();
  });
});
