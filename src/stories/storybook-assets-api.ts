import type { AssetsApi } from "../components/assets/types";

/**
 * A do-nothing AssetsApi for stories. AssetsProvider needs an `api` or a
 * `client`; card stories only render what they're given, so every call
 * resolves empty and nothing reaches a server.
 */
export const storybookAssetsApi: AssetsApi = {
  fetchAssetsAndFolders: async () => ({ assets: [], folders: [] }),
  fetchAssets: async () => [],
  deleteAssets: async () => {},
  renameAsset: async () => {},
  moveAssets: async () => {},
  downloadAsset: async () => new Blob(),
  createFolder: async (name, parentId) =>
    ({ id: "storybook-folder", uuid: "storybook-folder", name, parent_id: parentId }) as unknown as Awaited<
      ReturnType<AssetsApi["createFolder"]>
    >,
  updateFolder: async () => {},
  deleteFolder: async () => {},
  deleteFolders: async () => {},
  downloadFolderContents: async () => new Blob(),
  fetchLink: async () => {
    throw new Error("Links aren't available in Storybook.");
  },
  createLink: async () => {
    throw new Error("Links aren't available in Storybook.");
  },
  updateLink: async () => {},
  fetchCanvases: async () => [],
};
