import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const readSource = (relativePath) =>
  fs.readFileSync(path.join(rootDir, relativePath), "utf8");

test("MemberRoleSelect works inside modal DrawerDialog (modal=true, pointerEvents=auto, onSelect)", () => {
  const source = readSource("src/components/spaces/MemberRoleSelect.tsx");

  assert.match(source, /modal\s*=\s*true/);
  assert.match(source, /<DropdownMenu\s+modal=\{modal\}>/);
  assert.match(source, /pointerEvents:\s*"auto"/);
  assert.match(source, /onSelect=\{\(\)\s*=>\s*onValueChange\(roleOption\.value\)\}/);
  // The accessible name keeps the current role, so screen readers announce it.
  assert.match(source, /aria-label=\{`\$\{t\("membersManager\.selectRole"\)\}: \$\{t\(selectedRole\.labelKey\)\}`\}/);

  // Logical RTL classes instead of physical left/right
  assert.ok(!source.includes("text-left"), "should use text-start instead of text-left");
  assert.ok(!source.includes("pr-8"), "should use pe-8 instead of pr-8");
  assert.ok(!source.includes("right-4"), "should use end-4 instead of right-4");
  assert.ok(!source.includes("ml-2"), "should use ms-2 instead of ml-2");

  // Zero em or en dashes
  assert.ok(!source.includes("\u2014"), "em dash found in MemberRoleSelect.tsx");
  assert.ok(!source.includes("\u2013"), "en dash found in MemberRoleSelect.tsx");
});

test("MembersManager forwards selected pendingRole to inviteMembers and resets to initialRole fallback", () => {
  const source = readSource("src/components/spaces/MembersManager.tsx");

  assert.match(
    source,
    /await\s+api\.inviteMembers\(spaceId,\s*emailsToSubmit,\s*pendingRole\)/,
  );
  assert.match(source, /setPendingRole\(initialRole\s*\?\?\s*"viewer"\)/);
});

test("MembersTable keeps the inline role menu non-modal", () => {
  const source = readSource(
    "src/components/spaces/MembersAndNumbersParts/MembersTable.tsx",
  );

  assert.match(source, /<MemberRoleSelect[\s\S]*?modal=\{false\}[\s\S]*?\/>/);
});

test("ManageMembersModal raises the mobile drawer above its own overlay", () => {
  const dialog = readSource("src/components/ui/drawer-dialog.tsx");
  const modal = readSource(
    "src/components/space-selector/components/modals/ManageMembersModal.tsx",
  );

  assert.match(dialog, /cn\("max-h-\[calc\(100vh-3rem\)\]", drawerClassName\)/);

  const zIndex = (attr) => {
    const match = modal.match(new RegExp(`${attr}="[^"]*z-\\[(\\d+)\\]`));
    assert.ok(match, `${attr} with a z-index not found`);
    return Number(match[1]);
  };
  assert.ok(zIndex("drawerClassName") > zIndex("overlayClassName"));
});
