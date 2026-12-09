import { describe, expect, it, vi } from "vitest";
import { createAssetsApi } from "../lib/create-api";
import { createContentBrowserApi } from "../../content-browser/lib/create-api";

// FolderResource on backend dev since 2026-12-08: id is the numeric row id,
// uuid the uuid. Products address folders by uuid everywhere.
const newShape = {
  id: 42,
  uuid: "u-42",
  name: "Q4",
  parent_id: "u-1",
  children: [{ id: 43, uuid: "u-43", name: "Week 1", parent_id: "u-42" }],
};
const oldShape = { id: "u-7", name: "Brand", parent_id: null };

const clientWith = (folders: unknown[]) => ({
  get: vi.fn(async () => ({ data: { data: { assets: [], folders } } })),
  post: vi.fn(async () => ({ data: { data: { id: 44, uuid: "u-44", name: "New", parent_id: null } } })),
  put: vi.fn(async () => ({ data: {} })),
  delete: vi.fn(async () => ({ data: {} })),
});

describe("folder ids are uuids", () => {
  it("assets browser: listed folders and their children carry the uuid as id", async () => {
    const api = createAssetsApi(clientWith([newShape, oldShape]));
    const { folders } = await api.fetchAssetsAndFolders(null);
    expect(folders.map((f) => f.id)).toEqual(["u-42", "u-7"]);
    expect(folders[0].parent_id).toBe("u-1");
    expect(folders[0].children?.[0].id).toBe("u-43");
    expect(folders[1]).toMatchObject({ id: "u-7", assets_count: 0, children: [] });
  });

  it("assets browser: a new folder comes back with its uuid as id", async () => {
    const api = createAssetsApi(clientWith([]));
    expect((await api.createFolder("New", null)).id).toBe("u-44");
  });

  it("content browser: listed folders carry the uuid as id", async () => {
    const api = createContentBrowserApi(clientWith([newShape, oldShape]));
    const { folders } = await api.fetchAssets(null);
    expect(folders.map((f) => f.id)).toEqual(["u-42", "u-7"]);
  });
});
