import type { Preview } from "@storybook/react";
import "/src/styles.css";

const preview: Preview = {
  parameters: {
    // nitxui components use next/navigation (App Router), e.g. UserAccount;
    // without this, @storybook/nextjs throws "invariant expected app router
    // to be mounted".
    nextjs: { appDirectory: true },
    actions: { argTypesRegex: "^on[A-Z].*" },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/,
      },
    },
  },
};

export default preview;
