import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const readSource = (relativePath) =>
  fs.readFileSync(path.join(process.cwd(), relativePath), "utf8");

test("a failed members request shows an error with Try again, not \"No members yet\"", () => {
  const source = readSource("src/components/spaces/MembersAndNumbers.tsx");
  // The status starts pending, is ready only after the latest load succeeds, and failed when it throws.
  assert.match(source, /useState<"pending" \| "ready" \| "failed">\("pending"\)/);
  assert.match(source, /setInvitations\(invitationsData\);\s*setMembersStatus\("ready"\);/);
  assert.match(source, /if \(latestLoad\.isLatest\(load\)\) \{\s*console\.error\("Failed to fetch data", error\);\s*setMembersStatus\("failed"\);/);
  // Failure swaps the table for ErrorState, whose Try again reloads.
  assert.match(source, /membersStatus === "failed" \? \(\s*<ErrorState\s*message=\{t\("membersAndNumbers\.loadMembersFailed"\)\}\s*onRetry=\{fetchData\}/);
  // Until the first response the skeleton shows, so the empty state can't flash.
  assert.match(source, /loading=\{loading \|\| membersStatus === "pending"\}/);
  assert.match(source, /pendingInvitesContent=\{membersStatus === "failed" \? null : pendingInvitesContent\}/);
});

test("the load error message exists in English and Arabic, without dashes", () => {
  for (const lang of ["en", "ar"]) {
    const messages = JSON.parse(readSource(`src/messages/${lang}/nitxuilib.json`));
    const text = messages.membersAndNumbers?.loadMembersFailed ?? "";
    assert.ok(text, `${lang}: membersAndNumbers.loadMembersFailed`);
    assert.ok(!/[–—]/.test(text), `${lang}: dash in loadMembersFailed`);
  }
});
