import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { canManageSpace, resolveSpaceRole } from "../../../spaces/member-role-config.ts";

const source = fs.readFileSync(
  path.join(process.cwd(), "src/components/space-selector/components/SpaceCard.tsx"),
  "utf8",
);

test("the card decides from owner_id and the signed-in user, like Members & Numbers", () => {
  assert.match(source, /currentUserId,\s*\} = useSpaceSelector\(\);/);
  assert.match(
    source,
    /const canManage = canManageSpace\(\s*resolveSpaceRole\(\{\s*role: targetSpace\?\.role,\s*ownerId: targetSpace\?\.owner_id,\s*userId: currentUserId,\s*\}\),\s*\);/,
  );
});

test("Rename, the separator and Delete show only when the user can manage; Manage members always shows", () => {
  assert.match(source, /\{canManage \? \(\s*<DropdownMenuItem[\s\S]*?setModal\("renameSpace"\)[\s\S]*?<\/DropdownMenuItem>\s*\) : null\}/);
  assert.match(source, /\{canManage \? \(\s*<>\s*<DropdownMenuSeparator \/>[\s\S]*?setModal\("deleteConfirmation"\)[\s\S]*?<\/>\s*\) : null\}/);
  // Manage members sits outside both guards.
  const manage = source.indexOf('setModal("membersAndNumbers")');
  const renameGuardEnd = source.indexOf(") : null}", source.indexOf('setModal("renameSpace")'));
  const deleteGuardStart = source.lastIndexOf("{canManage ? (", source.indexOf('setModal("deleteConfirmation")'));
  assert.ok(manage > renameGuardEnd && manage < deleteGuardStart);
});

const ME = "u-me";
const OTHER = "u-other";
const shows = (space, userId) => canManageSpace(resolveSpaceRole({ role: space.role, ownerId: space.owner_id, userId }));

test("who sees Rename and Delete", () => {
  // The owner, including the creator of a space (role manager).
  assert.equal(shows({ role: "owner", owner_id: ME }, ME), true);
  assert.equal(shows({ role: "manager", owner_id: ME }, ME), true);
  // Anyone else.
  for (const role of ["manager", "editor", "viewer"]) assert.equal(shows({ role, owner_id: OTHER }, ME), false, role);
  // Without currentUserId, as today: every item.
  assert.equal(shows({ role: "viewer", owner_id: OTHER }, undefined), true);
});
