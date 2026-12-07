import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  getSpaceSettingsId,
  resolveSpaceSettingsName,
  withSpaceImage,
} from "../space-settings.ts";

const readSource = (relativePath) =>
  fs.readFileSync(path.join(process.cwd(), relativePath), "utf8");

const MODAL = "src/components/user-account/account-preferences-modal.tsx";
const MEMBERS = "src/components/spaces/MembersAndNumbers.tsx";

test("uses the id the space selector sends to the spaces api", () => {
  assert.equal(getSpaceSettingsId({ space_uuid: "s1", uuid: "u1", proxyId: "p1" }), "s1");
  assert.equal(getSpaceSettingsId({ space_uuid: "", uuid: "u1", proxyId: "p1" }), "u1");
  assert.equal(getSpaceSettingsId({ space_uuid: "  ", proxyId: "p1" }), "p1");
  assert.equal(getSpaceSettingsId({}), "");
  assert.equal(getSpaceSettingsId(null), "");
  assert.equal(getSpaceSettingsId(undefined), "");
});

test("shows the saved name until the host passes the space again", () => {
  const space = { space_uuid: "s1", name: "Marketing" };
  assert.equal(resolveSpaceSettingsName(space, null), "Marketing");

  const saved = { spaceId: "s1", nameAtSave: "Marketing", name: "Growth" };
  // The host hasn't refreshed yet: the saved name shows.
  assert.equal(resolveSpaceSettingsName(space, saved), "Growth");
  // The host refreshed: its name wins, including a later rename made elsewhere.
  assert.equal(resolveSpaceSettingsName({ ...space, name: "Growth" }, saved), "Growth");
  assert.equal(resolveSpaceSettingsName({ ...space, name: "Brand" }, saved), "Brand");
});

test("a name saved for one space never shows on another", () => {
  const saved = { spaceId: "s1", nameAtSave: "Marketing", name: "Growth" };
  assert.equal(resolveSpaceSettingsName({ space_uuid: "s2", name: "Marketing" }, saved), "Marketing");
  assert.equal(resolveSpaceSettingsName(null, saved), "");
});

test("applies a saved image the way the space selector does", () => {
  const space = { space_uuid: "s1", name: "Marketing", image_url: "https://cdn/old.png" };
  const withImage = withSpaceImage(space, "https://cdn/new.png");
  assert.equal(withImage.avatar, "https://cdn/new.png");
  assert.equal(withImage.image, "https://cdn/new.png");
  assert.equal(withImage.name, "Marketing");

  // Removing the image clears every field the avatar reads.
  const removed = withSpaceImage(space, undefined);
  assert.equal(removed.avatar, undefined);
  assert.equal(removed.image, undefined);
  assert.equal(removed.image_url, undefined);

  // A local preview is never stored on the space.
  assert.equal(withSpaceImage(space, "blob:http://localhost/1").avatar, undefined);
});

test("General Settings shows Space Settings only when the host passes a space", () => {
  const modal = readSource(MODAL);
  assert.match(modal, /export type SettingsSectionKey = [^;]*"space"/);
  assert.match(modal, /spaceSettings\?: SpaceSettingsConfig;/);
  assert.match(modal, /if \(shouldShowSpace\) \{\s*list\.push\(\{\s*key: "space"/);
  assert.match(modal, /const shouldShowSpace = Boolean\(\s*spaceSettings &&/);
});

test("Space Settings reuses Members & Numbers with the selector's role check", () => {
  const modal = readSource(MODAL);
  assert.match(modal, /<MembersAndNumbers[\s\S]*?layout="embedded"/);
  assert.match(modal, /key=\{settingsSpaceId\}/);
  assert.match(
    modal,
    /currentUserRole=\{resolveSpaceRole\(\{\s*role: settingsSpace\.role,\s*ownerId: settingsSpace\.owner_id,\s*userId: spaceSettings\.currentUserId,/,
  );
  // Image editing stays behind the host's opt-in until the backend saves images.
  assert.match(modal, /enableImageUpload=\{spaceSettings\.enableImageUpload\}/);
});

test("the embedded layout keeps the same handlers and the tabs layout stays the default", () => {
  const members = readSource(MEMBERS);
  assert.match(members, /layout = "tabs",/);
  assert.match(members, /onSave=\{handleUpdateSpace\}/);
  assert.equal(members.match(/<SettingsTabContent/g).length, 1);
  assert.equal(members.match(/<MembersTable/g).length, 1);
  assert.match(members, /embedded=\{isEmbedded\}/);
});

test("the desktop modal keeps one height and scrolls the active panel", () => {
  const modal = readSource(MODAL);
  assert.match(modal, /const SETTINGS_PANEL_HEIGHT_PX = \d+;/);
  assert.match(modal, /h-\[min\(var\(--settings-panel-height\),calc\(88dvh-8rem\)\)\]/);
  assert.match(modal, /data-settings-panel=""\s*className="[^"]*h-full[^"]*overflow-y-auto/);
});
