// .storybook/main.cts
//
// CommonJS on purpose: package.json is "type": "module", so Node treats a
// main.ts here as ESM, and Storybook 8 loads this file with require(),
// which fails on Node 22+. A .cts file is CommonJS regardless of the
// package type, so it loads everywhere and `__dirname` is built in.

import type { StorybookConfig } from "@storybook/nextjs";
import path from "path";
import dotenv from "dotenv";

const config: StorybookConfig = {
  stories: ["../src/**/*.stories.@(js|jsx|mjs|ts|tsx)", "../src/**/*.mdx"],
  addons: [
    "@storybook/addon-links",
    "@storybook/addon-essentials",
    "@storybook/addon-interactions",
    "@storybook/addon-actions",
  ],
  framework: {
    name: "@storybook/nextjs",
    options: {},
  },

  docs: {},

  // package.json lists only dist/styles.css under "sideEffects", so webpack
  // drops the preview's import of src/styles.css and every story renders
  // without Tailwind. Mark the source stylesheet as having side effects here,
  // for Storybook only.
  webpackFinal: async (webpackConfig) => {
    webpackConfig.module?.rules?.push({
      test: /src[\\/]styles\.css$/,
      sideEffects: true,
    });
    return webpackConfig;
  },

  // Expose NEXT_PUBLIC_* values from .env to stories as process.env.
  // Storybook's env option does this itself. Don't add a webpack
  // DefinePlugin from the standalone "webpack" package in webpackFinal:
  // @storybook/nextjs builds with Next's bundled webpack, and a plugin from
  // another webpack copy crashes the build ("Cannot read properties of
  // undefined (reading 'tap')").
  env: (config) => {
    dotenv.config({ path: path.resolve(__dirname, "../.env") });

    const nextPublicVariables = Object.fromEntries(
      Object.entries(process.env).filter(
        (entry): entry is [string, string] =>
          entry[0].startsWith("NEXT_PUBLIC_") && typeof entry[1] === "string",
      ),
    );

    return { ...config, ...nextPublicVariables };
  },
};
export default config;
