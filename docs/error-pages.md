# Error pages

Full-screen error pages from the [Error Pages Figma file](https://www.figma.com/design/cVeZ7u64BKsF1ucATHHfkN/Error-Pages?node-id=1-12).
Stories are under **Components/ErrorPages**.

## Which page to use

| Page | Status or state | Action | Figma frame |
| --- | --- | --- | --- |
| `SessionExpiredPage` | 401 | `signIn` (required) | 5:24 |
| `AccessDeniedPage` | 403 | `requestAccess`, `switchAccount` | 5:38 |
| `NotFoundPage` | 404 | Link to `homeHref`, default `/` | 1:28 |
| `InvalidLinkPage` | Invalid or expired link | `requestLink` (required) | 5:53 |
| `TooManyRequestsPage` | 429 | `onRetry`, locked for `retryAfter` seconds | 5:67 |
| `ServerErrorPage` | 500 and unexpected errors | `onRetry` | 5:81 |
| `BadGatewayPage` | 502 | `onRetry` | 5:95 |
| `ServiceUnavailablePage` | 503 | `onRetry` | 5:109 |
| `GatewayTimeoutPage` | 504 | `onRetry` | 5:123 |
| `OfflinePage` | `navigator.onLine` is false | `onRetry`, ignored while offline | 5:137 |

Frame 5:9, named "505", is a copy of the 404 frame and has no page here.

- `onRetry` reloads the page unless you pass your own.
- Every page accepts `title`, `description`, `language` and `className`.
- `ErrorPage` is the layout on its own, for an error without a ready-made page.
- The text uses the app's font. The design uses Inter.

## Using them in a Next.js app

```tsx
// app/not-found.tsx
"use client";
import { NotFoundPage } from "nitxui";

export default function NotFound() {
  return <NotFoundPage />;
}
```

```tsx
// app/error.tsx
"use client";
import { ServerErrorPage } from "nitxui";

export default function RootError({ reset }: { reset: () => void }) {
  return <ServerErrorPage onRetry={reset} />;
}
```

`app/global-error.tsx` replaces the root layout, so it must render `<html>` and
`<body>` and import the app's global styles itself.

The pages follow the app's i18next language. In an app that doesn't use i18next,
pass it: `<NotFoundPage language={locale} />`.

The pages only draw the screen. They don't set the HTTP status; the route that
renders them does. When the server in front of an app answers with 502, 503 or
504, the app never runs, so those responses need static HTML on that server.

Illustrations are WebP files in the package, between 42 and 69 KB each. Next.js
serves them as static files, with no setup in the app, and the browser downloads
one only when its page is shown. The offline illustration is embedded in the
JavaScript instead, about 45 KB, so it shows without a connection.

Use nitxui 2.5.6 or later. Version 2.5.5 embeds all ten illustrations, which adds
about 528 KB of compressed JavaScript to apps that import the whole package, for
example with `import("nitxui")`.

## Where each app plugs them in

Checked on each repo's `origin/dev` on 15 December 2026.

| App | Language source | Fallback routes today | To add or replace |
| --- | --- | --- | --- |
| nitx-signage-dash | i18next | `app/not-found.tsx` | Replace it; add `error`, `global-error` |
| nitx-studio-dash | i18next | `app/error.tsx`, `app/global-error.tsx` (both handle offline) | Replace both; add `not-found` |
| nitx-ads-dash | i18next | `(main)/error.tsx`, `campaigns/create/[type]/not-found.tsx` | Review both; add root `not-found`, `error`, `global-error` |
| nitx-publisher-dash | i18next | None | Add `not-found`, `error`, `global-error` |
| nitx-reach-dash | i18next | None, though 20 files call `notFound()` | Add `not-found`, `error`, `global-error` |
| my-nitx-dash | i18next | None | Add `not-found`, `error`, `global-error` |
| nitx-pay | i18next | None | Add `not-found`, `error`, `global-error` |
| nitx-auth | No i18next, no nitxui | None | Install nitxui; add all three, plus `InvalidLinkPage` and `TooManyRequestsPage` where its flows need them |
| nitx-main-landing | next-intl, no nitxui | `app/not-found.tsx`, `app/[locale]/not-found.tsx` | Install nitxui; replace both; add `error`, `global-error` |
| nitx-screen | No i18next, no nitxui | None | Install nitxui; add `not-found`, `error`, `global-error` |
| nitx-admin-dash | i18next | `app/not-found.tsx`, `app/error.tsx`, `app/global-error.tsx` | Replace all three |
| nitx-ads-landing | i18next, no nitxui | None | Install nitxui; add `not-found`, `error`, `global-error` |
| nitx-blog | next-intl, no nitxui | None | Install nitxui; add `not-found`, `error`, `global-error` |
| nitx-help | next-intl, no nitxui | None | Install nitxui; add `not-found`, `error`, `global-error` |
| monshaat-landing (`main`) | Astro, no React | None | Can't render these React pages as is. Add a static `src/pages/404.astro` that follows the design, or add the React integration |

The 401, 403 and offline pages apply to every signed-in dashboard, wherever the
app handles an ended session, a refused page or a lost connection.

StateLode also lists nitx-dev-platform and nitx-drive. No repository was found
under those names, so they haven't been checked.
