import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

const source = readFileSync(new URL("../pages.tsx", import.meta.url), "utf8");
const references = [
  ...source.matchAll(/new URL\("\.\/illustrations\/([\w-]+\.webp)", import\.meta\.url\)/g),
].map((match) => match[1]);

// An embedded illustration ships in the JavaScript of every page of an app that
// imports the whole package, so only the one that must show offline may be.
test("only the offline illustration is embedded in the JavaScript", () => {
  const imports = [...source.matchAll(/from "\.\/illustrations\/([\w-]+\.webp)"/g)];
  assert.deepEqual(
    imports.map((match) => match[1]),
    ["offline.webp"],
  );
});

// An app's build fails when a referenced file is missing.
test("every other illustration is referenced by URL and exists", () => {
  const directory = new URL("../illustrations/", import.meta.url);
  const files = readdirSync(directory).filter((file) => file !== "offline.webp");
  assert.deepEqual([...references].sort(), files.sort());
});
