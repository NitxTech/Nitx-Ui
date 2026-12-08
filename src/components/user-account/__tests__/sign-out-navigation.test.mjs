import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const source = fs.readFileSync(
  path.join(process.cwd(), "src/components/user-account/account.tsx"),
  "utf8",
);

// The Nitx mobile apps stop the sign out navigation to open the phone's
// account settings. A Next.js router keeps a stopped navigation as pending and
// ignores later requests for the same address, so Sign out worked only once.
test("Sign out is a plain browser navigation, not a router one", () => {
  assert.match(
    source,
    /const handleSignOut = \(\) => \{\s*window\.location\.replace\(\s*`\$\{process\.env\.NEXT_PUBLIC_AUTH_URL\}\/signout\?session=\$\{auth_user\}`\s*\);/,
  );
  assert.doesNotMatch(source, /router\.(replace|push)\(/);
  assert.doesNotMatch(source, /useRouter/);
});

test("both the dropdown and the mobile account page sign out the same way", () => {
  assert.match(source, /onClick=\{handleSignOut\}/);
  assert.match(source, /onSignOut=\{\(\) => \{[\s\S]{0,80}handleSignOut\(\);/);
});
