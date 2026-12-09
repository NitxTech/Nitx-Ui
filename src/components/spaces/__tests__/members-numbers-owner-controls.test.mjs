import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { canManageSpace, resolveSpaceRole, toMemberRole, withSpaceOwner } from "../member-role-config.ts";
import { createLatestLoad, loadMembersAndInvitations } from "../load-members.ts";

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

test("only the Owner manages the space; no role keeps every control, an unknown one is read-only", () => {
  assert.equal(canManageSpace("owner"), true);
  assert.equal(canManageSpace("Owner"), true);
  assert.equal(canManageSpace("manager"), false);
  assert.equal(canManageSpace("editor"), false);
  assert.equal(canManageSpace("viewer"), false);
  // Not passed: every control, as before roles.
  assert.equal(canManageSpace(undefined), true);
  // Passed but not known: read-only.
  assert.equal(canManageSpace(null), false);
  assert.equal(canManageSpace("admin"), false);
});

const USER = "9f3c2a10-1111-4b4b-8c8c-000000000001";
const OTHER = "9f3c2a10-2222-4b4b-8c8c-000000000002";

test("the owner is whoever owner_id names, whatever the space's role says", () => {
  // Create space gives its creator the role "manager".
  assert.equal(resolveSpaceRole({ role: "manager", ownerId: USER, userId: USER }), "owner");
  assert.equal(resolveSpaceRole({ role: "owner", ownerId: USER, userId: USER }), "owner");
  // Ids compare without case or surrounding spaces.
  assert.equal(resolveSpaceRole({ role: "manager", ownerId: ` ${USER.toUpperCase()} `, userId: USER }), "owner");
  assert.ok(canManageSpace(resolveSpaceRole({ role: "manager", ownerId: USER, userId: USER })));
});

test("someone else's space gives their own role, never owner", () => {
  assert.equal(resolveSpaceRole({ role: "manager", ownerId: OTHER, userId: USER }), "manager");
  assert.equal(resolveSpaceRole({ role: "editor", ownerId: OTHER, userId: USER }), "editor");
  assert.equal(resolveSpaceRole({ role: "Viewer", ownerId: OTHER, userId: USER }), "viewer");
  // A role of "owner" that owner_id contradicts isn't trusted.
  assert.equal(resolveSpaceRole({ role: "owner", ownerId: OTHER, userId: USER }), null);
  for (const role of ["manager", "editor", "viewer", "owner"]) {
    assert.equal(canManageSpace(resolveSpaceRole({ role, ownerId: OTHER, userId: USER })), false, role);
  }
});

test("without owner_id only a role of owner manages; anything unclear is read-only", () => {
  assert.equal(resolveSpaceRole({ role: "owner", userId: USER }), "owner");
  assert.equal(resolveSpaceRole({ role: "manager", userId: USER }), "manager");
  assert.equal(resolveSpaceRole({ role: undefined, userId: USER }), null);
  assert.equal(resolveSpaceRole({ role: "admin", ownerId: OTHER, userId: USER }), null);
  // The space isn't in the list yet.
  assert.equal(canManageSpace(resolveSpaceRole({ userId: USER })), false);
});

test("without the signed-in user every control shows, as in 2.3.21", () => {
  assert.equal(resolveSpaceRole({ role: "viewer", ownerId: OTHER }), undefined);
  assert.equal(resolveSpaceRole({ role: "viewer", ownerId: OTHER, userId: "  " }), undefined);
  assert.equal(canManageSpace(resolveSpaceRole({ role: "viewer", ownerId: OTHER })), true);
});

const MEMBERS = [{ id: USER, name: "Ada", email: "ada@example.com", role: "manager" }];
const INVITES = [{ id: "i1", email: "new@example.com", role: "viewer", status: "pending", createdAt: "2026-12-01" }];
const forbidden = () => Object.assign(new Error("Forbidden"), { response: { status: 403 } });

function fakeApi({ members = MEMBERS, invitations = INVITES, membersError, invitationsError } = {}) {
  const calls = { members: 0, invitations: 0 };
  return {
    calls,
    fetchMembers: async () => {
      calls.members += 1;
      if (membersError) throw membersError;
      return members;
    },
    fetchInvitations: async () => {
      calls.invitations += 1;
      if (invitationsError) throw invitationsError;
      return invitations;
    },
  };
}

test("the owner gets members and invitations", async () => {
  const api = fakeApi();
  assert.deepEqual(await loadMembersAndInvitations(api, "s1", { canManage: true }), {
    members: MEMBERS,
    invitations: INVITES,
  });
});

test("a non-owner gets the members without asking for invitations", async () => {
  const api = fakeApi({ invitationsError: forbidden() });
  const result = await loadMembersAndInvitations(api, "s1", { canManage: false });
  assert.deepEqual(result, { members: MEMBERS, invitations: [] });
  assert.equal(api.calls.invitations, 0);
});

test("refused invitations still leave the member list", async () => {
  const api = fakeApi({ invitationsError: forbidden() });
  const originalError = console.error;
  console.error = () => {};
  try {
    const result = await loadMembersAndInvitations(api, "s1", { canManage: true });
    assert.deepEqual(result, { members: MEMBERS, invitations: [] });
  } finally {
    console.error = originalError;
  }
});

test("an older, slower load can't overwrite a newer one", async () => {
  // A read-only load starts while the role loads, then the owner's load starts
  // and finishes first; the older one finishes last with no invitations.
  const latestLoad = createLatestLoad();
  const shown = {};
  const deferred = () => {
    let resolve;
    const promise = new Promise((r) => (resolve = r));
    return { promise, resolve };
  };
  const slowReadOnly = deferred();
  const run = async (result) => {
    const load = latestLoad.start();
    const data = await result;
    if (latestLoad.isLatest(load)) Object.assign(shown, data);
  };

  const first = run(slowReadOnly.promise);
  await run(Promise.resolve({ members: MEMBERS, invitations: INVITES }));
  slowReadOnly.resolve({ members: MEMBERS, invitations: [] });
  await first;

  assert.deepEqual(shown, { members: MEMBERS, invitations: INVITES });
  assert.equal(latestLoad.isLatest(1), false);
  assert.equal(latestLoad.isLatest(2), true);
});

test("a failed member list still fails", async () => {
  const api = fakeApi({ membersError: new Error("down") });
  await assert.rejects(loadMembersAndInvitations(api, "s1", { canManage: true }), /down/);
});

test("MembersAndNumbers takes the user's role and passes the permission down", () => {
  const source = readSource("src/components/spaces/MembersAndNumbers.tsx");
  assert.match(source, /currentUserRole\?: string \| null;/);
  assert.match(source, /const canManage = canManageSpace\(currentUserRole\);/);
  assert.equal((source.match(/canManage=\{canManage\}/g) ?? []).length, 2);
  assert.match(source, /canEdit=\{canManage\}/);

  // Members and invitations load through loadMembersAndInvitations, so a non-owner
  // still gets the member list.
  assert.match(source, /loadMembersAndInvitations\(api, spaceId, \{ canManage \}\)/);
  // Only the latest load updates the screen.
  assert.match(source, /const load = latestLoad\.start\(\);/);
  assert.match(source, /if \(!latestLoad\.isLatest\(load\)\) return;\s*setMembers\(membersData\);/);

  // The space selector works the role out from owner_id and the signed-in user,
  // not from the space's role alone.
  const modal = readSource("src/components/space-selector/components/modals/MembersAndNumbersModal.tsx");
  assert.match(modal, /currentUserRole=\{resolveSpaceRole\(\{\s*role: targetSpace\?\.role,\s*ownerId: targetSpace\?\.owner_id,\s*userId: currentUserId,\s*\}\)\}/);
});

test("members table hides invite, the role menu and Remove without permission", () => {
  const source = readSource(`${PARTS}/MembersTable.tsx`);
  assert.match(source, /canManage = true,/);
  assert.match(source, /onInvite=\{canManage \? onOpenInviteModal : undefined\}/);
  assert.match(source, /\{canManage \? \(\s*<Button[\s\S]*?onClick=\{onOpenInviteModal\}/);
  assert.match(source, /\{canManage \? \(\s*<MemberRoleSelect[\s\S]*?\) : \(\s*<div className=\{TABLE_ROLE_CELL_CLASS\}>\{t\(`roles\.\$\{member\.role\}`\)\}<\/div>/);
  assert.match(source, /\{canRemove \? \(\s*<DropdownMenuItem[\s\S]*?onRemove\(member\)/);
  assert.match(source, /canRemove=\{canManage\}/);
  // "Invite teammates to start collaborating." shows only to someone who can invite.
  assert.match(source, /\{canManage \? \(\s*<p[^>]*>\s*\{sectionDescription\}/);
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

test("the member owner_id names is listed as Owner, whatever role is stored", () => {
  const stored = [
    { id: USER, name: "Ada", email: "ada@example.com", role: "manager" },
    { id: OTHER, name: "Bo", email: "bo@example.com", role: "editor" },
  ];
  const listed = withSpaceOwner(stored, ` ${USER.toUpperCase()} `);
  assert.equal(listed[0].role, "owner");
  assert.equal(listed[1].role, "editor");
  // The loaded members are not changed.
  assert.equal(stored[0].role, "manager");
  // No owner_id, or nobody it names: the stored roles show as before.
  assert.equal(withSpaceOwner(stored, undefined), stored);
  assert.equal(withSpaceOwner(stored, "  "), stored);
  assert.deepEqual(withSpaceOwner(stored, "someone-else"), stored);
});

test("the owner's row has a locked role in both places that show Members & Numbers", () => {
  const table = readSource(`${PARTS}/MembersTable.tsx`);
  assert.match(table, /disabled=\{member\.role === "owner"\}/);
  for (const file of [
    "src/components/space-selector/components/modals/MembersAndNumbersModal.tsx",
    "src/components/user-account/account-preferences-modal.tsx",
  ]) {
    assert.match(readSource(file), /ownerId=\{\w+\??\.owner_id\}/, file);
  }
});
