import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const readSource = (relativePath) =>
  fs.readFileSync(path.join(rootDir, relativePath), "utf8");
const readMessages = (lang) =>
  JSON.parse(readSource(`src/messages/${lang}/nitxuilib.json`));

test("MembersManager refuses emails that already belong to the space", () => {
  const source = readSource("src/components/spaces/MembersManager.tsx");

  // Members come from the caller or are fetched, and are compared case-insensitively.
  assert.match(source, /existingMemberEmails\?: string\[\]/);
  assert.match(source, /fetchMembers\(spaceId\)/);
  assert.match(source, /\.trim\(\)\.toLowerCase\(\)/);

  // Adding a member's email shows the inline error instead of a chip.
  assert.match(source, /isExistingMember\(cleanEmail\)/);
  assert.match(source, /t\("membersManager\.alreadyMember", \{ email: cleanEmail \}\)/);
  // Submitting never sends a member's email.
  assert.match(source, /emailsToSubmit\.find\(isExistingMember\)/);
  // The error is announced and tied to the input.
  assert.match(source, /role="alert"/);
  assert.match(source, /aria-describedby=\{emailError \? "members-manager-email-error" : undefined\}/);

  // Refused invites explain themselves.
  assert.match(source, /isPermissionDenied\(error\)/);
  assert.match(source, /getServerErrorMessage\(error\)/);

  // Every hook runs before the component can return early.
  const earlyReturn = source.indexOf("if (!spaceId || !api?.inviteMembers) return null;");
  const lastHook = Math.max(
    source.lastIndexOf("useState("),
    source.lastIndexOf("useEffect("),
    source.lastIndexOf("useMemo("),
  );
  assert.ok(earlyReturn > lastHook, "early return must come after the hooks");
});

test("permission and already-member messages exist in English and Arabic", () => {
  for (const lang of ["en", "ar"]) {
    const messages = readMessages(lang);
    assert.ok(messages.permissionErrors?.action, `${lang}: permissionErrors.action`);
    assert.ok(messages.permissionErrors?.upload, `${lang}: permissionErrors.upload`);
    assert.match(messages.membersManager?.alreadyMember ?? "", /\{\{email\}\}/, `${lang}: alreadyMember`);

    const copy = JSON.stringify([messages.permissionErrors, messages.membersManager.alreadyMember]);
    assert.ok(!copy.includes("—"), `${lang}: em dash in new copy`);
    assert.ok(!copy.includes("–"), `${lang}: en dash in new copy`);
  }
});

test("both upload flows show the permission message when the server refuses", () => {
  for (const file of [
    "src/components/assets/lib/create-asset-uploader.ts",
    "src/components/content-browser/components/UploadModal.tsx",
  ]) {
    const source = readSource(file);
    assert.match(source, /if \(isPermissionDenied\(error\)\)/, file);
    assert.match(source, /id: "upload-permission-denied"/, file);
  }
  assert.match(
    readSource("src/components/assets/components/modals/UploadModal.tsx"),
    /noUploadPermission: t\("permissionErrors\.upload"\)/,
  );
});
