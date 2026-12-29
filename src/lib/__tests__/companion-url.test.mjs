import assert from "node:assert/strict";
import test from "node:test";

import { LOCAL_COMPANION_URL, resolveCompanionUrl } from "../companion-url.ts";

test("an empty or blank Companion URL means there is no Companion", () => {
  assert.equal(resolveCompanionUrl(""), undefined);
  assert.equal(resolveCompanionUrl("   "), undefined);
  assert.equal(resolveCompanionUrl(undefined, ""), undefined);
});

test("a Companion URL that was never set falls back to the local Companion", () => {
  assert.equal(resolveCompanionUrl(), LOCAL_COMPANION_URL);
  assert.equal(resolveCompanionUrl(undefined, undefined), LOCAL_COMPANION_URL);
});

test("a real Companion URL is kept", () => {
  assert.equal(resolveCompanionUrl("https://uppy.dev.nitx.app"), "https://uppy.dev.nitx.app");
  assert.equal(resolveCompanionUrl(" https://uppy.nitx.app "), "https://uppy.nitx.app");
});

test("the app's own value wins over the environment, even when it is empty", () => {
  assert.equal(resolveCompanionUrl("https://uppy.nitx.app", ""), "https://uppy.nitx.app");
  assert.equal(resolveCompanionUrl(undefined, "https://uppy.nitx.app"), "https://uppy.nitx.app");
  assert.equal(resolveCompanionUrl("", "https://uppy.nitx.app"), undefined);
});
