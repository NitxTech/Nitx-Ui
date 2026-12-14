import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const source = fs.readFileSync(
  path.join(process.cwd(), "src/components/space-selector/components/SpaceSelectorContent.tsx"),
  "utf8",
);

// Members are managed from General Settings now, so the dropdown only
// switches, browses and creates spaces.
test("the space dropdown has no Manage Members item", () => {
  assert.doesNotMatch(source, /sidebar\.Manage Members/);
  assert.doesNotMatch(source, /setModal\("membersAndNumbers"\)/);
});

test("the dropdown still offers Browse More and New Space, with one separator above them", () => {
  assert.match(source, /setModal\("browseSpace"\)/);
  assert.match(source, /setModal\("newSpace"\)/);
  assert.equal(source.match(/<DropdownMenuSeparator \/>/g)?.length, 1);
});
