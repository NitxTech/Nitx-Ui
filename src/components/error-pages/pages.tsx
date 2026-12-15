import React, { useEffect, useState } from "react";
import { useNitxUiTranslation } from "../../i18n/nitxuilib";
import { ErrorPage } from "./error-page";
import { useRetryCountdown } from "./use-retry-countdown";
import offlineImage from "./illustrations/offline.webp";
import type {
  AccessDeniedPageProps,
  ErrorPageProps,
  InvalidLinkPageProps,
  NotFoundPageProps,
  RetryPageProps,
  SessionExpiredPageProps,
  TooManyRequestsPageProps,
} from "./types";

// Illustrations are separate files, so the browser downloads one only when its
// page is shown. Keep each `new URL("...", import.meta.url)` written out in
// full: bundlers find the file by that exact pattern. The offline illustration
// is imported instead, which embeds it, because it must show without a connection.

const reloadPage = () => window.location.reload();

/** 401: the session ended and the user has to sign in again. */
export const SessionExpiredPage: React.FC<SessionExpiredPageProps> = ({
  signIn,
  title,
  description,
  language,
  className,
}) => {
  const { t } = useNitxUiTranslation(language);
  return (
    <ErrorPage
      status={401}
      illustration={new URL("./illustrations/session-expired.webp", import.meta.url).href}
      title={title ?? t("errorPages.sessionExpired.title")}
      description={description ?? t("errorPages.sessionExpired.description")}
      primaryAction={{ ...signIn, label: signIn.label ?? t("errorPages.sessionExpired.signIn") }}
      language={language}
      className={className}
    />
  );
};

/** 403: the user is signed in but may not see this page. */
export const AccessDeniedPage: React.FC<AccessDeniedPageProps> = ({
  requestAccess,
  switchAccount,
  title,
  description,
  language,
  className,
}) => {
  const { t } = useNitxUiTranslation(language);
  return (
    <ErrorPage
      status={403}
      illustration={new URL("./illustrations/access-denied.webp", import.meta.url).href}
      title={title ?? t("errorPages.accessDenied.title")}
      description={description ?? t("errorPages.accessDenied.description")}
      primaryAction={
        requestAccess && {
          ...requestAccess,
          label: requestAccess.label ?? t("errorPages.accessDenied.requestAccess"),
        }
      }
      secondaryAction={
        switchAccount && {
          ...switchAccount,
          label: switchAccount.label ?? t("errorPages.accessDenied.switchAccount"),
        }
      }
      language={language}
      className={className}
    />
  );
};

/** 404: the page doesn't exist. */
export const NotFoundPage: React.FC<NotFoundPageProps> = ({
  homeHref = "/",
  title,
  description,
  language,
  className,
}) => {
  const { t } = useNitxUiTranslation(language);
  return (
    <ErrorPage
      status={404}
      illustration={new URL("./illustrations/not-found.webp", import.meta.url).href}
      title={title ?? t("errorPages.notFound.title")}
      description={description ?? t("errorPages.notFound.description")}
      primaryAction={{ href: homeHref, label: t("errorPages.notFound.backToHome") }}
      language={language}
      className={className}
    />
  );
};

/** An invitation, reset or share link that is invalid or has expired. */
export const InvalidLinkPage: React.FC<InvalidLinkPageProps> = ({
  requestLink,
  title,
  description,
  language,
  className,
}) => {
  const { t } = useNitxUiTranslation(language);
  return (
    <ErrorPage
      illustration={new URL("./illustrations/invalid-link.webp", import.meta.url).href}
      title={title ?? t("errorPages.invalidLink.title")}
      description={description ?? t("errorPages.invalidLink.description")}
      primaryAction={{
        ...requestLink,
        label: requestLink.label ?? t("errorPages.invalidLink.requestLink"),
      }}
      language={language}
      className={className}
    />
  );
};

/** 429: too many requests. Counts down `retryAfter` before allowing a retry. */
export const TooManyRequestsPage: React.FC<TooManyRequestsPageProps> = ({
  retryAfter = 0,
  onRetry = reloadPage,
  title,
  description,
  language,
  className,
}) => {
  const { t } = useNitxUiTranslation(language);
  const secondsLeft = useRetryCountdown(retryAfter);
  const time =
    secondsLeft < 60
      ? t("errorPages.tooManyRequests.seconds", { count: secondsLeft })
      : t("errorPages.tooManyRequests.minutes", { count: Math.ceil(secondsLeft / 60) });

  return (
    <ErrorPage
      status={429}
      illustration={new URL("./illustrations/too-many-requests.webp", import.meta.url).href}
      title={title ?? t("errorPages.tooManyRequests.title")}
      description={description ?? t("errorPages.tooManyRequests.description")}
      primaryAction={{
        label:
          secondsLeft > 0
            ? t("errorPages.tooManyRequests.tryAgainIn", { time })
            : t("buttons.tryAgain"),
        onClick: onRetry,
        disabled: secondsLeft > 0,
      }}
      language={language}
      className={className}
    />
  );
};

type RetryErrorPageProps = RetryPageProps & {
  name: "serverError" | "badGateway" | "serviceUnavailable" | "gatewayTimeout";
  status: number;
  illustration: ErrorPageProps["illustration"];
};

const RetryErrorPage = ({
  name,
  onRetry = reloadPage,
  title,
  description,
  language,
  ...props
}: RetryErrorPageProps) => {
  const { t } = useNitxUiTranslation(language);
  return (
    <ErrorPage
      {...props}
      language={language}
      title={title ?? t(`errorPages.${name}.title`)}
      description={description ?? t(`errorPages.${name}.description`)}
      primaryAction={{ label: t("buttons.tryAgain"), onClick: onRetry }}
    />
  );
};

/** 500, and any unexpected error an error boundary catches. */
export const ServerErrorPage: React.FC<RetryPageProps> = (props) => (
  <RetryErrorPage
    {...props}
    name="serverError"
    status={500}
    illustration={new URL("./illustrations/server-error.webp", import.meta.url).href}
  />
);

/** 502: a server got an invalid response from another one. */
export const BadGatewayPage: React.FC<RetryPageProps> = (props) => (
  <RetryErrorPage
    {...props}
    name="badGateway"
    status={502}
    illustration={new URL("./illustrations/bad-gateway.webp", import.meta.url).href}
  />
);

/** 503: the service is down for a short while. */
export const ServiceUnavailablePage: React.FC<RetryPageProps> = (props) => (
  <RetryErrorPage
    {...props}
    name="serviceUnavailable"
    status={503}
    illustration={new URL("./illustrations/service-unavailable.webp", import.meta.url).href}
  />
);

/** 504: a server took too long to answer. */
export const GatewayTimeoutPage: React.FC<RetryPageProps> = (props) => (
  <RetryErrorPage
    {...props}
    name="gatewayTimeout"
    status={504}
    illustration={new URL("./illustrations/gateway-timeout.webp", import.meta.url).href}
  />
);

/** The browser has no connection. Its illustration is embedded, so it shows offline. */
export const OfflinePage: React.FC<RetryPageProps> = ({
  onRetry = reloadPage,
  title,
  description,
  language,
  className,
}) => {
  const { t } = useNitxUiTranslation(language);
  const [stillOffline, setStillOffline] = useState(false);

  useEffect(() => {
    const clearNotice = () => setStillOffline(false);
    window.addEventListener("online", clearNotice);
    return () => window.removeEventListener("online", clearNotice);
  }, []);

  const handleRetry = () => {
    // Reloading without a connection would swap this page for the browser's own.
    if (!navigator.onLine) {
      setStillOffline(true);
      return;
    }
    onRetry();
  };

  return (
    <ErrorPage
      illustration={offlineImage}
      title={title ?? t("errorPages.offline.title")}
      description={description ?? t("errorPages.offline.description")}
      primaryAction={{ label: t("errorPages.offline.retry"), onClick: handleRetry }}
      notice={stillOffline ? t("errorPages.offline.stillOffline") : undefined}
      language={language}
      className={className}
    />
  );
};
