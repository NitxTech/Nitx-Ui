import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { canManageSpace, toMemberRole } from "../member-role-config.ts";

const rootDir = process.cwd();
const readSource = (relativePath) =>
  fs.readFileSync(path.join(rootDir, relativePath), "utf8");
const PARTS = "src/components/spaces/MembersAndNumbersParts";

test("reads a member role from the space data, in any case", () => {
  assert.equal(toMemberRole("owner"), "owner");
  assert.equal(toMemberRole(" Manager "), "manager");
  assert.equal(toMemberRole("VIEWER"), "viewer");
  assert.equal(toMemberRole("admin"), undefined);
  assert.equal(toMemberRole(""), undefined);
  assert.equal(toMemberRole(null), undefined);
  assert.equal(toMemberRole(3), undefined);
});

test("only the Owner manages the space; an unknown role keeps today's controls", () => {
  assert.equal(canManageSpace("owner"), true);
  assert.equal(canManageSpace("Owner"), true);
  assert.equal(canManageSpace("manager"), false);
  assert.equal(canManageSpace("editor"), false);
  assert.equal(canManageSpace("viewer"), false);
  assert.equal(canManageSpace(undefined), true);
  assert.equal(canManageSpace(null), true);
});

test("MembersAndNumbers takes the user's role and passes the permission down", () => {
  const source = readSource("src/components/spaces/MembersAndNumbers.tsx");
  assert.match(source, /currentUserRole\?: string \| null;/);
  assert.match(source, /const canManage = canManageSpace\(currentUserRole\);/);
  assert.equal((source.match(/canManage=\{canManage\}/g) ?? []).length, 2);
  assert.match(source, /canEdit=\{canManage\}/);

  // The space selector must not pass the space's role: a creator's role is "manager",
  // so it would hide the controls from owners. It comes back with the owner_id fix.
  assert.doesNotMatch(
    readSource("src/components/space-selector/components/modals/MembersAndNumbersModal.tsx"),
    /currentUserRole=/,
  );
});

test("members table hides invite, the role menu and Remove without permission", () => {
  const source = readSource(`${PARTS}/MembersTable.tsx`);
  assert.match(source, /canManage = true,/);
  assert.match(source, /onInvite=\{canManage \? onOpenInviteModal : undefined\}/);
  assert.match(source, /\{canManage \? \(\s*<Button[\s\S]*?onClick=\{onOpenInviteModal\}/);
  assert.match(source, /\{canManage \? \(\s*<MemberRoleSelect[\s\S]*?\) : \(\s*<div className=\{TABLE_ROLE_CELL_CLASS\}>\{t\(`roles\.\$\{member\.role\}`\)\}<\/div>/);
  assert.match(source, /\{canRemove \? \(\s*<DropdownMenuItem[\s\S]*?onRemove\(member\)/);
  assert.match(source, /canRemove=\{canManage\}/);
});

test("invitations keep only Copy email without permission", () => {
  const source = readSource(`${PARTS}/InvitationsTable.tsx`);
  assert.match(source, /\{canManage \? \(\s*<DropdownMenuItem[\s\S]*?onResend\(invite\.id\)/);
  assert.match(source, /\{canManage \? \(\s*<>[\s\S]*?onCopyInviteLink\(invite\)[\s\S]*?onRevoke\(invite\)/);
  // Copy email stays outside the permission check.
  const copyEmail = source.indexOf("onCopyEmail(invite.email)");
  const resendEnd = source.indexOf(") : null}", source.indexOf("onResend(invite.id)"));
  const linkStart = source.indexOf("onCopyInviteLink(invite)");
  assert.ok(copyEmail > resendEnd && copyEmail < linkStart);
});

test("settings are read-only with no Save without permission", () => {
  const source = readSource(`${PARTS}/SettingsTabContent.tsx`);
  assert.match(source, /canEdit = true,/);
  assert.match(source, /enableImageUpload && canEdit \?/);
  assert.match(source, /readOnly=\{!canEdit\}/);
  assert.match(source, /t\("membersAndNumbers\.settingsOwnerOnly"\)/);
  assert.match(source, /\{canEdit \? \(\s*<div className="pt-4">[\s\S]*?onClick=\{onSave\}/);
});

test("the owner-only note exists in English and Arabic, without dashes", () => {
  for (const lang of ["en", "ar"]) {
    const messages = JSON.parse(readSource(`src/messages/${lang}/nitxuilib.json`));
    const note = messages.membersAndNumbers?.settingsOwnerOnly ?? "";
    assert.ok(note, `${lang}: membersAndNumbers.settingsOwnerOnly`);
    assert.ok(!/[–—]/.test(note), `${lang}: dash in settingsOwnerOnly`);
  }
});
