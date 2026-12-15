import type React from "react";

/** A button on an error page. Give it an `href` to render a link instead. */
export interface ErrorPageAction {
  /** Overrides the default label. */
  label?: string;
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
}

/** Props every error page accepts. */
export interface ErrorPageBaseProps {
  /** Overrides the default headline. */
  title?: string;
  /** Overrides the default supporting text. */
  description?: string;
  /** "en" or "ar". Follows i18next by default; set it in apps that don't use i18next. */
  language?: string;
  className?: string;
}

export interface ErrorPageProps extends ErrorPageBaseProps {
  title: string;
  description: string;
  /** Image URL, or the object Next.js returns for an imported image. */
  illustration: string | { src: string };
  /** HTTP status drawn in the illustration, read out by screen readers. */
  status?: number;
  primaryAction?: ErrorPageAction & { label: string };
  secondaryAction?: ErrorPageAction & { label: string };
  /** Short message announced below the buttons, such as a failed retry. */
  notice?: React.ReactNode;
}

export interface NotFoundPageProps extends ErrorPageBaseProps {
  /** Where "Back to home" goes. Defaults to "/". */
  homeHref?: string;
}

export interface SessionExpiredPageProps extends ErrorPageBaseProps {
  /** Signs the user in again. */
  signIn: ErrorPageAction;
}

export interface AccessDeniedPageProps extends ErrorPageBaseProps {
  /**
   * The default description mentions both actions. Pass your own
   * `description` when you leave one out.
   */
  requestAccess?: ErrorPageAction;
  switchAccount?: ErrorPageAction;
}

export interface InvalidLinkPageProps extends ErrorPageBaseProps {
  /** Asks for a new link. */
  requestLink: ErrorPageAction;
}

/** Pages whose only action is trying again. */
export interface RetryPageProps extends ErrorPageBaseProps {
  /** Runs on "Try again", e.g. `reset` in error.tsx. Reloads the page by default. */
  onRetry?: () => void;
}

export interface TooManyRequestsPageProps extends RetryPageProps {
  /** Seconds from the `Retry-After` header. The button counts down, then unlocks. */
  retryAfter?: number;
}
