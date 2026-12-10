import assert from "node:assert/strict";
import test from "node:test";

import {
  filterPickerAssets,
  filterPickerFolders,
  getPickerSizeLabel,
  getPickerThumbnail,
  togglePickedAsset,
} from "../lib/picker-assets.ts";
import { sortItems } from "../../assets/lib/sort-items.ts";

const asset = (uuid, type, name, extra = {}) => ({
  uuid,
  type,
  name,
  is_ready: true,
  created_at: "2026-01-01T00:00:00Z",
  ...extra,
});

const ASSETS = [
  asset("1", "image", "Lobby poster"),
  asset("2", "video", "Promo reel"),
  asset("3", "document", "Menu"),
  asset("4", "link", "Weather page"),
];

test("the type filter matches the Assets page's tabs", () => {
  const ids = (filter, term = "") => filterPickerAssets(ASSETS, filter, term).map((a) => a.uuid);
  assert.deepEqual(ids("all"), ["1", "2", "3", "4"]);
  assert.deepEqual(ids("media"), ["1", "2"]);
  assert.deepEqual(ids("document"), ["3"]);
  assert.deepEqual(ids("link"), ["4"]);
  assert.deepEqual(ids("all", "  PRO "), ["2"]);
  assert.deepEqual(ids("document", "promo"), []);
});

test("folders show only beside every type, and follow the search", () => {
  const folders = [{ name: "Summer" }, { name: "Winter" }];
  assert.deepEqual(filterPickerFolders(folders, "all", ""), folders);
  assert.deepEqual(filterPickerFolders(folders, "all", "win"), [{ name: "Winter" }]);
  assert.deepEqual(filterPickerFolders(folders, "media", ""), []);
});

test("a card's picture follows the asset's type and readiness", () => {
  assert.deepEqual(
    getPickerThumbnail(asset("1", "image", "a", { image: { thumbnail_path: "/t.png" } })),
    { src: "/t.png", kind: "image", processing: false },
  );
  assert.deepEqual(getPickerThumbnail(asset("1", "video", "a", { is_ready: false })), {
    src: "",
    kind: "video",
    processing: true,
  });
  assert.deepEqual(
    getPickerThumbnail(asset("1", "document", "a", { document: { mime_type: "application/pdf" } })),
    { src: "/pdf.svg", kind: "document", processing: false },
  );
  assert.deepEqual(getPickerThumbnail(asset("1", "document", "a", { document: { mime_type: "x/y" } })), {
    src: "",
    kind: "document",
    processing: false,
  });
  // A link has no processing step: with no preview it shows the link icon.
  assert.deepEqual(getPickerThumbnail(asset("1", "link", "a", { is_ready: false })), {
    src: "",
    kind: "link",
    processing: false,
  });
});

test("the size column reads the asset's own size, or stays empty", () => {
  assert.equal(getPickerSizeLabel(asset("1", "image", "a", { image: { size: "2 MB" } })), "2 MB");
  assert.equal(getPickerSizeLabel(asset("1", "image", "a")), "");
  assert.equal(getPickerSizeLabel(asset("1", "link", "a")), "");
});

test("picking keeps the assets, toggles them off, and honours single select", () => {
  const [a, b] = ASSETS;
  assert.deepEqual(togglePickedAsset([], a, false), [a]);
  assert.deepEqual(togglePickedAsset([a], b, false), [a, b]);
  assert.deepEqual(togglePickedAsset([a, b], a, false), [b]);
  assert.deepEqual(togglePickedAsset([a], b, true), [b]);
  assert.deepEqual(togglePickedAsset([a], a, true), []);
});

test("sorting orders by date or name without changing the input", () => {
  const items = [
    { name: "beta", created_at: "2026-02-01T00:00:00Z" },
    { name: "Alpha", created_at: "2026-03-01T00:00:00Z" },
    { name: "gamma", created_at: "2026-01-01T00:00:00Z" },
  ];
  const names = (sortBy) => sortItems(items, sortBy).map((i) => i.name);
  assert.deepEqual(names("last_added"), ["Alpha", "beta", "gamma"]);
  assert.deepEqual(names("oldest"), ["gamma", "beta", "Alpha"]);
  assert.deepEqual(names("name_asc"), ["Alpha", "beta", "gamma"]);
  assert.deepEqual(names("name_desc"), ["gamma", "beta", "Alpha"]);
  assert.equal(items[0].name, "beta");
});
