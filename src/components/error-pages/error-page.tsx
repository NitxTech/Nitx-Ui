import React from "react";
import { useNitxUiTranslation } from "../../i18n/nitxuilib";
import { cn } from "../../lib/utils";
import { NitxLogoWatermark } from "../ad-blocker/nitx-logo-watermark";
import { Button, type ButtonProps } from "../ui/button";
import type { ErrorPageAction, ErrorPageProps } from "./types";

const ActionButton = ({
  action,
  variant,
}: {
  action: ErrorPageAction & { label: string };
  variant: ButtonProps["variant"];
}) => {
  const className =
    "h-[52px] min-w-0 px-6 text-base font-medium tabular-nums sm:text-base focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900";

  if (action.href && !action.disabled) {
    // A plain link, so it also works when the app's router is what failed.
    return (
      <Button asChild variant={variant} className={className}>
        <a href={action.href} onClick={action.onClick}>
          {action.label}
        </a>
      </Button>
    );
  }
  return (
    <Button
      type="button"
      variant={variant}
      className={className}
      onClick={action.onClick}
      disabled={action.disabled}
    >
      {action.label}
    </Button>
  );
};

/**
 * Full-screen error layout: logo, illustration, headline, supporting text and
 * up to two actions. Apps normally use a ready-made page such as NotFoundPage;
 * use this one directly for an error the library has no page for.
 */
export const ErrorPage: React.FC<ErrorPageProps> = ({
  title,
  description,
  illustration,
  status,
  primaryAction,
  secondaryAction,
  notice,
  language: languageOverride,
  className,
}) => {
  const { t, language } = useNitxUiTranslation(languageOverride);
  const isArabic = language === "ar";

  return (
    <main
      lang={language}
      // Set here because global-error.tsx replaces the layout that sets `dir`.
      dir={isArabic ? "rtl" : "ltr"}
      className={cn(
        // Equal outer rows keep the content centred under the logo, and grow
        // instead of overlapping when the screen is short.
        "grid min-h-screen w-full grid-cols-1 grid-rows-[1fr_auto_1fr] bg-background px-6 text-foreground supports-[min-height:100dvh]:min-h-dvh",
        className,
      )}
    >
      <div className="flex items-start justify-center pb-8 pt-[clamp(1.5rem,8.9vh,89px)]">
        <span role="img" aria-label="Nitx">
          <NitxLogoWatermark className="h-9 w-auto text-[#0000FF] sm:h-[52px] dark:text-white" />
        </span>
      </div>

      <div className="mx-auto flex w-full max-w-[1041px] flex-col items-center gap-5 text-center sm:gap-[30px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={typeof illustration === "string" ? illustration : illustration.src}
          alt={status ? t("errorPages.statusAlt", { status }) : ""}
          width={549}
          height={275}
          className="h-auto w-full max-w-[549px]"
        />
        <h1
          className={cn(
            "w-full text-balance text-[32px] font-semibold sm:text-5xl lg:text-[64px]",
            // Letter spacing breaks joined Arabic letters, which also need more height.
            isArabic
              ? "leading-[1.3] sm:leading-[1.3] lg:leading-[1.3]"
              : "leading-[1.05] tracking-[-0.03em] sm:leading-[1.05] lg:leading-[1.05]",
          )}
        >
          {title}
        </h1>
        <p className="w-full text-pretty text-base leading-normal text-[#4D5261] sm:text-xl sm:leading-normal dark:text-zinc-400">
          {description}
        </p>
        {(primaryAction || secondaryAction) && (
          <div className="flex w-full flex-col justify-center gap-3 sm:flex-row">
            {primaryAction && <ActionButton action={primaryAction} variant="default" />}
            {secondaryAction && <ActionButton action={secondaryAction} variant="outline" />}
          </div>
        )}
      </div>

      <p role="status" className="pb-8 pt-4 text-center text-sm text-[#4D5261] dark:text-zinc-400">
        {notice}
      </p>
    </main>
  );
};
