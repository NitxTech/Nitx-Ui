import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  DELETE_ACCOUNT_CONFIRM_PATH,
  DELETE_ACCOUNT_REQUEST_PATH,
  deleteAccountErrorMessage,
  deletedAccountSignOutUrl,
  isCompleteDeleteAccountCode,
  isDeleteAccountCodeAlreadySent,
} from "../delete-account.ts";

const MODAL = "src/components/user-account/account-preferences-modal.tsx";
const readSource = (relativePath) =>
  fs.readFileSync(path.join(process.cwd(), relativePath), "utf8");

test("the endpoints are the backend's delete account routes", () => {
  assert.equal(DELETE_ACCOUNT_REQUEST_PATH, "/api/users/delete-account");
  assert.equal(DELETE_ACCOUNT_CONFIRM_PATH, "/api/users/delete-account/confirm");
});

test("a code is complete at exactly 6 digits", () => {
  assert.equal(isCompleteDeleteAccountCode("123456"), true);
  assert.equal(isCompleteDeleteAccountCode(" 123456 "), true);
  assert.equal(isCompleteDeleteAccountCode("12345"), false);
  assert.equal(isCompleteDeleteAccountCode("1234567"), false);
  assert.equal(isCompleteDeleteAccountCode("12a456"), false);
  assert.equal(isCompleteDeleteAccountCode(""), false);
});

test("only a 400 on the request call means a code already exists", () => {
  assert.equal(isDeleteAccountCodeAlreadySent("request", 400), true);
  assert.equal(isDeleteAccountCodeAlreadySent("request", 500), false);
  assert.equal(isDeleteAccountCodeAlreadySent("confirm", 400), false);
});

test("each failure maps to its own message, in both languages", () => {
  const cases = [
    ["request", 400, /already sent/, /أُرسل رمز/],
    ["request", 500, /Could not send/, /تعذر إرسال/],
    ["request", undefined, /Could not send/, /تعذر إرسال/],
    ["request", 429, /Too many attempts/, /محاولات كثيرة/],
    ["request", 401, /session has expired/, /انتهت جلستك/],
    ["confirm", 400, /wrong or has expired/, /غير صحيح/],
    ["confirm", 422, /wrong or has expired/, /غير صحيح/],
    ["confirm", 429, /Too many attempts/, /محاولات كثيرة/],
    ["confirm", 401, /session has expired/, /انتهت جلستك/],
    ["confirm", 500, /Could not delete/, /تعذر حذف/],
    ["confirm", undefined, /Could not delete/, /تعذر حذف/],
  ];
  for (const [step, status, english, arabic] of cases) {
    assert.match(deleteAccountErrorMessage(step, status, false), english, `${step} ${status} en`);
    assert.match(deleteAccountErrorMessage(step, status, true), arabic, `${step} ${status} ar`);
  }
});

test("no message uses an em or en dash", () => {
  for (const step of ["request", "confirm"]) {
    for (const status of [400, 401, 422, 429, 500, undefined]) {
      for (const isRTL of [false, true]) {
        assert.doesNotMatch(deleteAccountErrorMessage(step, status, isRTL), /[–—]/);
      }
    }
  }
});

test("the sign out targets the deleted account's session", () => {
  assert.equal(
    deletedAccountSignOutUrl("https://auth.example.test", 2),
    "https://auth.example.test/signout?session=2",
  );
  assert.equal(
    deletedAccountSignOutUrl("https://auth.example.test/", "0"),
    "https://auth.example.test/signout?session=0",
  );
  // No authUser prop: the account index is the first path segment.
  assert.equal(
    deletedAccountSignOutUrl("https://auth.example.test", undefined, "/3/space-1/screens"),
    "https://auth.example.test/signout?session=3",
  );
  // Nothing identifies the account: every account is signed out.
  assert.equal(
    deletedAccountSignOutUrl("https://auth.example.test", undefined, "/settings"),
    "https://auth.example.test/signout",
  );
});

test("the modal deletes through the backend when the host passes no handler", () => {
  const source = readSource(MODAL);

  assert.match(source, /const usesBuiltInDeletion = !onDeleteAccount;/);
  assert.match(source, /postToNitxApi\(DELETE_ACCOUNT_REQUEST_PATH, undefined, \{ apiClient, apiUrl \}\)/);
  assert.match(source, /postToNitxApi\(\s*DELETE_ACCOUNT_CONFIRM_PATH,\s*\{ code: deleteCodeInput\.trim\(\) \}/);
  // A host handler still takes over when it is given.
  assert.match(source, /if \(onDeleteAccount\) \{\s*await onDeleteAccount\(/);
  // The old dead end is gone.
  assert.doesNotMatch(source, /Account deletion is not available from this app/);
});

test("success is only shown after the delete call resolved, then the account is signed out", () => {
  const source = readSource(MODAL);
  const confirm = source.indexOf("DELETE_ACCOUNT_CONFIRM_PATH,");
  const done = source.indexOf("setIsAccountDeleted(true);");
  const signOut = source.indexOf("deletedAccountSignOutUrl(", done);

  assert.ok(confirm > 0 && done > confirm, "deleted state is set after the confirm call");
  assert.ok(signOut > done, "the sign out follows the deleted state");
  assert.match(source, /if \(isAccountDeleted\) \{\s*return \(\s*<div\s+role="status"/);
  // Nothing can be submitted or cancelled once the account is gone.
  assert.match(source, /!isDeletingAccount && !isAccountDeleted;/);
  assert.match(source, /if \(isDeletingAccount \|\| isAccountDeleted\) return;/);
});

test("server messages are replaced by translated ones", () => {
  const source = readSource(MODAL);
  assert.match(source, /deleteAccountErrorMessage\("request", status, isRTL\)/);
  assert.match(source, /deleteAccountErrorMessage\("confirm", getErrorStatus\(err\), isRTL\)/);
});
