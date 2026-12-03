import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

// @storybook/nextjs builds stories with Next's bundled webpack but takes some
// plugins from the separately installed "webpack" package. When the two
// versions differ, `npm run storybook` and `npm run build-storybook` crash
// with "Cannot read properties of undefined (reading 'tap')". So the webpack
// dev dependency is pinned to the version Next bundles; when Next is updated,
// update the pin to match.
test("the webpack dev dependency matches the webpack bundled in next", () => {
  const installed = require("webpack/package.json").version;
  const bundled = require("next/dist/compiled/webpack/bundle5.js")().webpack.version;
  assert.equal(
    installed,
    bundled,
    `webpack ${installed} is installed but next bundles ${bundled}: set "webpack": "${bundled}" in devDependencies`,
  );
});

test("the webpack dev dependency is pinned exactly", () => {
  const range = require("../../../package.json").devDependencies.webpack;
  assert.match(range, /^\d+\.\d+\.\d+$/, `webpack should be an exact version, not "${range}"`);
});
