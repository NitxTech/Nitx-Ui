import React, { useEffect } from "react";
import type { Decorator, Meta, StoryObj } from "@storybook/react";
import i18next from "i18next";
import { initReactI18next } from "react-i18next";
import {
  AccessDeniedPage,
  BadGatewayPage,
  ErrorPage,
  GatewayTimeoutPage,
  InvalidLinkPage,
  NotFoundPage,
  OfflinePage,
  ServerErrorPage,
  ServiceUnavailablePage,
  SessionExpiredPage,
  TooManyRequestsPage,
} from "../components/error-pages";

if (!i18next.isInitialized) {
  i18next.use(initReactI18next).init({ lng: "en", fallbackLng: "en", resources: {} });
}

const WithLanguageAndTheme: Decorator = (Story, { args, parameters }) => {
  const language = parameters.language ?? "en";
  useEffect(() => {
    void i18next.changeLanguage(language);
    return () => void i18next.changeLanguage("en");
  }, [language]);
  return (
    <div className={parameters.dark ? "dark" : undefined}>
      <Story args={args} />
    </div>
  );
};

/**
 * Full-screen error pages from the "Error Pages" Figma file. Use the viewport
 * toolbar for phone widths, and Tab to reach the buttons.
 */
const meta: Meta<typeof ErrorPage> = {
  title: "Components/ErrorPages",
  component: ErrorPage,
  parameters: { layout: "fullscreen" },
  decorators: [WithLanguageAndTheme],
};

export default meta;
type Story = StoryObj;

const log = (name: string) => () => console.info(name);

export const SessionExpired401: Story = {
  render: () => <SessionExpiredPage signIn={{ onClick: log("sign in") }} />,
};

export const AccessDenied403: Story = {
  render: () => (
    <AccessDeniedPage
      requestAccess={{ onClick: log("request access") }}
      switchAccount={{ onClick: log("switch account") }}
    />
  ),
};

export const NotFound404: Story = { render: () => <NotFoundPage /> };

export const InvalidOrExpiredLink: Story = {
  render: () => <InvalidLinkPage requestLink={{ onClick: log("request link") }} />,
};

/** The button counts down, then unlocks. */
export const TooManyRequests429: Story = {
  render: () => <TooManyRequestsPage retryAfter={10} onRetry={log("retry")} />,
};

export const ServerError500: Story = {
  render: () => <ServerErrorPage onRetry={log("retry")} />,
};

export const BadGateway502: Story = {
  render: () => <BadGatewayPage onRetry={log("retry")} />,
};

export const ServiceUnavailable503: Story = {
  render: () => <ServiceUnavailablePage onRetry={log("retry")} />,
};

export const GatewayTimeout504: Story = {
  render: () => <GatewayTimeoutPage onRetry={log("retry")} />,
};

/** Set the browser offline in its dev tools to see the "still offline" message. */
export const Offline: Story = {
  render: () => <OfflinePage onRetry={log("retry")} />,
};

export const Dark: Story = { ...AccessDenied403, parameters: { dark: true } };

export const Arabic: Story = { ...AccessDenied403, parameters: { language: "ar" } };
