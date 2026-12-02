import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const readSource = (relativePath) =>
  fs.readFileSync(path.join(rootDir, relativePath), "utf8");
const readJson = (relativePath) => JSON.parse(readSource(relativePath));

const MODAL = "src/components/content-browser/components/AddContentModal.tsx";

test("AddContentModal cards are buttons with aria-pressed, not clickable divs", () => {
  const source = readSource(MODAL);

  // The shared selectable card is a real button that reports its state.
  assert.match(source, /<button\s+type="button"\s+aria-pressed=\{selected\}/);
  // Folders open with a button too.
  assert.match(source, /<button\s+type="button"\s+key=\{folder\.id\}/);
  // No div carries a click handler any more.
  assert.doesNotMatch(source, /<div[^>]*\bonClick=/s);
  // Focus is visible.
  assert.match(source, /focus-visible:ring-2/);
});

test("AddContentModal shows full names, truncated by CSS only", () => {
  const source = readSource(MODAL);

  assert.ok(!source.includes(".slice(0, 10)"), "asset names must not be cut to 10 characters");
  assert.ok(!source.includes(".slice(0, 20)"), "folder names must not be cut to 20 characters");
  assert.match(source, /dir="auto"/);
  assert.match(source, /title=\{asset\.name\}/);
  assert.match(source, /title=\{folder\.name\}/);
});

test("AddContentModal keeps load errors apart from the empty state, with Retry", () => {
  const source = readSource(MODAL);

  assert.ok(!source.includes(".catch(console.error)"), "fetch failures must be recorded, not only logged");
  assert.match(source, /role="alert"/);
  assert.match(source, /onClick=\{\(\) => retry\(resource\)\}/);
  for (const resource of ["assets", "layouts", "sequences", "channels", "apps", "canvas"]) {
    assert.match(source, new RegExp(`reloadKeys\\.${resource}\\]`), `${resource} refetches on Retry`);
  }
  // The empty state is translated, not hardcoded English.
  assert.ok(!source.includes(">\n    No items found"), "empty state text must come from translations");
  assert.match(source, /t\("addContentModal\.noItems"\)/);
});

test("AddContentModal emptyAction is optional", () => {
  const types = readSource("src/components/content-browser/types.ts");
  assert.match(types, /emptyAction\?:\s*\{\s*label: string;\s*onClick: \(\) => void;\s*\}/);
});

test("AddContentModal Upload and Add keep readable text in dark mode", () => {
  // The space-selector Button's default variant now uses text-primary-foreground,
  // so the local dark-mode override is gone.
  const source = readSource(MODAL);
  assert.doesNotMatch(source, /PRIMARY_BUTTON_DARK_TEXT/);
  const button = readSource("src/components/space-selector/ui/button.tsx");
  assert.match(button, /default: "bg-primary text-primary-foreground hover:bg-primary\/90"/);
});

test("AddContentModal copy exists in English and Arabic with no em or en dashes", () => {
  for (const lang of ["en", "ar"]) {
    const copy = readJson(`src/messages/${lang}/nitxuilib.json`).addContentModal;
    for (const key of ["noItems", "loadFailed", "retry"]) {
      assert.equal(typeof copy[key], "string", `${lang}.addContentModal.${key}`);
      assert.ok(!/[–—]/.test(copy[key]), `dash in ${lang}.addContentModal.${key}`);
    }
  }
  const source = readSource(MODAL);
  const uiLines = source
    .split("\n")
    .filter((line) => !/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(line));
  assert.ok(!uiLines.some((line) => /[–—]/.test(line)), "dash in AddContentModal UI copy");
});
