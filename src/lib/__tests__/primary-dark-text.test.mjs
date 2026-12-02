import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

// Dark --primary is blue (#0000FF) with white --primary-foreground. Dark text on
// it (dark:text-zinc-800, from when dark primary was white) is about 1.7:1.
const root = path.join(process.cwd(), "src");
const files = [];
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "__tests__") walk(full);
    } else if (/\.(tsx?|jsx?)$/.test(entry.name)) files.push(full);
  }
};
walk(root);

// Every quoted class list: "...", '...' or `...`.
const classLists = (source) => source.match(/"[^"\n]*"|'[^'\n]*'|`[^`]*`/g) ?? [];
const solidPrimary = /(^|[\s"'`:])bg-primary(?=[\s"'`]|$)/;

test("no class list puts dark:text-zinc-800 on bg-primary", () => {
  const hits = [];
  for (const file of files) {
    for (const list of classLists(fs.readFileSync(file, "utf8"))) {
      if (list.includes("dark:text-zinc-800") && solidPrimary.test(list)) {
        hits.push(`${path.relative(process.cwd(), file)}: ${list.slice(0, 120)}`);
      }
    }
  }
  assert.deepEqual(hits, []);
});

test("the opacity modifiers the old replace broke stay intact", () => {
  for (const file of files) {
    const source = fs.readFileSync(file, "utf8");
    assert.doesNotMatch(source, /bg-primary dark:text-zinc-800\/\d+/, path.relative(process.cwd(), file));
  }
});

test("a dark hover never turns a white-text primary button white", () => {
  for (const file of files) {
    for (const list of classLists(fs.readFileSync(file, "utf8"))) {
      if (solidPrimary.test(list) && /\btext-white\b/.test(list)) {
        assert.doesNotMatch(list, /dark:hover:bg-white\b/, path.relative(process.cwd(), file));
      }
    }
  }
});
