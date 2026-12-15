import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import ar from "../../../messages/ar/nitxuilib.json";
import en from "../../../messages/en/nitxuilib.json";
import {
  AccessDeniedPage,
  BadGatewayPage,
  GatewayTimeoutPage,
  InvalidLinkPage,
  NotFoundPage,
  OfflinePage,
  ServerErrorPage,
  ServiceUnavailablePage,
  SessionExpiredPage,
  TooManyRequestsPage,
} from "..";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("error pages", () => {
  it.each([
    ["401", <SessionExpiredPage signIn={{ href: "/login" }} />, "Your session dozed off."],
    ["403", <AccessDeniedPage />, "This page is a tight squeeze."],
    ["404", <NotFoundPage />, "Oops. This page lost its balance."],
    ["429", <TooManyRequestsPage />, "Whoa, that's a lot at once."],
    ["500", <ServerErrorPage />, "We couldn't hold this one up."],
    ["502", <BadGatewayPage />, "Running hard, getting nowhere."],
    ["503", <ServiceUnavailablePage />, "Back after a quick snack."],
    ["504", <GatewayTimeoutPage />, "This one's taking its time."],
  ])("%s shows its headline and reads out its status", (status, page, headline) => {
    render(page);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(headline);
    expect(screen.getByAltText(`Error ${status}`)).toBeTruthy();
  });

  it("links back home from the 404 page", () => {
    render(<NotFoundPage homeHref="/spaces" />);
    expect(screen.getByRole("link", { name: "Back to home" }).getAttribute("href")).toBe("/spaces");
  });

  it("reaches and runs both 403 actions with the keyboard", async () => {
    const requestAccess = vi.fn();
    const switchAccount = vi.fn();
    const user = userEvent.setup();
    render(
      <AccessDeniedPage
        requestAccess={{ onClick: requestAccess }}
        switchAccount={{ onClick: switchAccount }}
      />,
    );
    await user.tab();
    await user.keyboard("{Enter}");
    await user.tab();
    await user.keyboard(" ");
    expect(requestAccess).toHaveBeenCalledOnce();
    expect(switchAccount).toHaveBeenCalledOnce();
  });

  it("requests a new link", async () => {
    const onClick = vi.fn();
    render(<InvalidLinkPage requestLink={{ onClick }} />);
    await userEvent.click(screen.getByRole("button", { name: "Request a new link" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("retries from a server error", async () => {
    const onRetry = vi.fn();
    render(<ServerErrorPage onRetry={onRetry} />);
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("locks the 429 retry until the countdown ends", () => {
    vi.useFakeTimers();
    const onRetry = vi.fn();
    render(<TooManyRequestsPage retryAfter={61} onRetry={onRetry} />);

    const button = screen.getByRole("button") as HTMLButtonElement;
    expect(button.textContent).toBe("Try again in 2 min");
    expect(button.disabled).toBe(true);

    act(() => void vi.advanceTimersByTime(31_000));
    expect(button.textContent).toBe("Try again in 30s");

    act(() => void vi.advanceTimersByTime(30_000));
    expect(button.textContent).toBe("Try again");
    fireEvent.click(button);
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("stays on the offline page until the connection is back", async () => {
    const onLine = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    const onRetry = vi.fn();
    render(<OfflinePage onRetry={onRetry} />);

    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).not.toHaveBeenCalled();
    expect(screen.getByRole("status").textContent).toBe("You're still offline.");

    onLine.mockReturnValue(true);
    act(() => void window.dispatchEvent(new Event("online")));
    expect(screen.getByRole("status").textContent).toBe("");
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("shows Arabic right to left when the app passes the language", () => {
    render(<NotFoundPage language="ar" />);
    expect(screen.getByRole("main").getAttribute("dir")).toBe("rtl");
    expect(screen.getByRole("heading").textContent).toBe(ar.errorPages.notFound.title);
    expect(screen.getByRole("link", { name: ar.errorPages.notFound.backToHome })).toBeTruthy();
  });

  it("has the same copy keys in both languages and no em or en dashes", () => {
    const keys = (value: object, prefix = ""): string[] =>
      Object.entries(value).flatMap(([key, child]) =>
        typeof child === "object" ? keys(child, `${prefix}${key}.`) : `${prefix}${key}`,
      );
    expect(keys(ar.errorPages)).toEqual(keys(en.errorPages));
    expect(JSON.stringify([en.errorPages, ar.errorPages])).not.toMatch(/[\u2013\u2014]/);
  });
});
