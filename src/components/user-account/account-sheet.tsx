"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useState, type ReactNode, type RefObject } from "react";
import { cn } from "../../lib/utils";
import { useNitxUiTranslation } from "../../i18n/nitxuilib";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { NitxAppsGrid } from "./nitx-apps-grid";

// The account menu below md: a full page, as in Figma (My Nitx, "Account &
// App Switcher - Mobile View", frames 17828:350 and 17831:3003). Sizes,
// radii and colours are the design's; the dark colours follow the dropdown.

export interface AccountSheetAccount {
  id: string;
  name: string;
  email: string;
  /** Already resolved to a URL, or undefined for the initials. */
  imageUrl?: string;
  /** Where choosing this account goes. Not used for the current one. */
  href: string;
}

interface AccountSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  current: AccountSheetAccount;
  others: AccountSheetAccount[];
  addAccountHref: string;
  authUser: number | string;
  /** Settings: the same entry as in the desktop menu. A link when `settingsHref` is set. */
  settingsHref?: string;
  onSettingsClick: (event: React.MouseEvent) => void;
  onSignOut: () => void;
  /** The control that opened the page: focus goes back to it on close. */
  returnFocusRef: RefObject<HTMLElement | null>;
}

const initials = (name: string) =>
  name
    .split(" ")
    .slice(0, 2)
    .map((part) => part?.[0]?.toUpperCase() || "")
    .join("");

// The design's own glyphs (Figma nodes 17828:407, 418, 437, 445, 448, 504).
const CloseGlyph = () => (
  <svg width="11" height="11" viewBox="0 0 11 11" fill="none" aria-hidden="true">
    <path d="M10 1L1 10M1 1L10 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const ChevronUpGlyph = ({ className }: { className?: string }) => (
  <svg width="10" height="6" viewBox="0 0 10 6" fill="none" aria-hidden="true" className={className}>
    <path d="M9 5L5 1L1 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const PlusGlyph = () => (
  <svg width="9.375" height="9.375" viewBox="0 0 9.375 9.375" fill="none" aria-hidden="true">
    <path d="M4.6875 0.75V8.625M0.75 4.6875H8.625" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const ChevronRightGlyph = () => (
  <svg width="6.5" height="11" viewBox="0 0 6.5 11" fill="none" aria-hidden="true" className="rtl:-scale-x-100">
    <path d="M1 10L5.5 5.5L1 1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const AccountSettingGlyph = () => (
  <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
    <path
      d="M7.79159 15.125C8.432 14.0179 9.62901 13.2731 10.9999 13.2731C12.3709 13.2731 13.5678 14.0179 14.2082 15.125M12.8333 9.16667C12.8333 10.1792 12.0124 11 11 11C9.98743 11 9.16662 10.1792 9.16662 9.16667C9.16662 8.15414 9.98743 7.33333 11 7.33333C12.0124 7.33333 12.8333 8.15414 12.8333 9.16667Z"
      stroke="currentColor"
      strokeWidth="1.375"
      strokeLinecap="round"
    />
    <path
      d="M20.1667 12.803V9.1971C17.548 9.1971 15.8452 6.35288 17.171 4.09467L13.9956 2.29176C12.6535 4.57788 9.34798 4.57779 8.00583 2.29167L4.8304 4.09458C6.1562 6.35282 4.452 9.1971 1.83333 9.1971V12.803C4.45196 12.803 6.15473 15.6472 4.82895 17.9054L8.00438 19.7083C9.34716 17.4211 12.6542 17.421 13.997 19.7082L17.1725 17.9053C15.8468 15.6471 17.5481 12.803 20.1667 12.803Z"
      stroke="currentColor"
      strokeWidth="1.375"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
const SignOutGlyph = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" className="rtl:-scale-x-100">
    <path
      d="M12.5 14.6875C12.4387 16.2307 11.1526 17.5412 9.42967 17.499C9.02883 17.4892 8.53342 17.3495 7.5426 17.07C5.15801 16.3973 3.08796 15.2669 2.5913 12.7346C2.5 12.2692 2.5 11.7453 2.5 10.6977V9.30225C2.5 8.25467 2.5 7.73088 2.5913 7.26538C3.08796 4.73304 5.15801 3.60263 7.5426 2.93003C8.53342 2.65053 9.02883 2.51079 9.42967 2.50099C11.1526 2.45884 12.4387 3.76922 12.5 5.31251"
      stroke="currentColor"
      strokeLinecap="round"
    />
    <path
      d="M17.5 10H8.33333M17.5 10C17.5 9.4165 15.8381 8.32627 15.4167 7.91667M17.5 10C17.5 10.5835 15.8381 11.6737 15.4167 12.0833"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const CARD = "w-full shrink-0 overflow-hidden rounded-[24px] bg-white dark:bg-zinc-900";
const DIVIDER = "h-px w-full shrink-0 bg-[#f3f4f6] dark:bg-zinc-800";
const ROW_FOCUS = "outline-none focus-visible:bg-zinc-50 dark:focus-visible:bg-zinc-800";

const AccountAvatar = ({ account, className, radius }: { account: AccountSheetAccount; className: string; radius: string }) => (
  <Avatar className={cn("shrink-0", radius, className)}>
    <AvatarImage className={cn("object-cover", radius)} src={account.imageUrl} />
    <AvatarFallback className="rounded-none bg-primary text-sm text-white dark:text-zinc-900">
      {initials(account.name)}
    </AvatarFallback>
  </Avatar>
);

/** One 36px icon slot followed by a 15px label: Settings and Sign Out. */
const ActionRow = ({ icon, label, trailing, className }: { icon: ReactNode; label: string; trailing?: ReactNode; className?: string }) => (
  <span className={cn("flex h-[50px] w-full items-center gap-[14px] px-[18px]", className)}>
    <span className="flex size-9 shrink-0 items-center justify-center">{icon}</span>
    <span className="min-w-0 flex-1 truncate text-start text-[15px] leading-none">{label}</span>
    {trailing}
  </span>
);

export const AccountSheet = ({
  open,
  onOpenChange,
  current,
  others,
  addAccountHref,
  authUser,
  settingsHref,
  onSettingsClick,
  onSignOut,
  returnFocusRef,
}: AccountSheetProps) => {
  const { t } = useNitxUiTranslation();
  const [accountsOpen, setAccountsOpen] = useState(true);
  const close = () => onOpenChange(false);

  const manageRow = (
    <ActionRow
      icon={<AccountSettingGlyph />}
      label={t("userAccount.settings") || "Settings"}
      trailing={
        <span className="flex size-[18px] shrink-0 items-center justify-center text-[#73737d] dark:text-zinc-400">
          <ChevronRightGlyph />
        </span>
      }
      className="text-[#212121] dark:text-zinc-100"
    />
  );

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          aria-describedby={undefined}
          data-testid="account-sheet"
          // A tap does not focus the avatar, so Radix has nothing to go back to.
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            returnFocusRef.current?.focus();
          }}
          className={cn(
            "fixed inset-0 z-[10000] flex flex-col gap-3 overflow-y-auto overscroll-contain bg-[#f3f4f6] px-4 pb-5 outline-none dark:bg-black",
            // The Nitx mobile apps draw the page behind the status bar and say how tall it is.
            "pt-[calc(12px+var(--safe-top,0px))]",
            "duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:slide-in-from-bottom-4 data-[state=closed]:slide-out-to-bottom-4 motion-reduce:animate-none",
          )}
          style={{ pointerEvents: "auto" }}
        >
          <DialogPrimitive.Title className="sr-only">{t("userAccount.title")}</DialogPrimitive.Title>

          <div className="flex h-11 w-full shrink-0 items-center justify-end">
            <DialogPrimitive.Close
              aria-label={t("userAccount.close")}
              className="flex size-10 items-center justify-center rounded-full bg-white text-[#212121] outline-none focus-visible:ring-2 focus-visible:ring-primary dark:bg-zinc-900 dark:text-zinc-100"
            >
              <CloseGlyph />
            </DialogPrimitive.Close>
          </div>

          <div className={cn(CARD, "flex flex-col")}>
            <div className="flex w-full items-center gap-[14px] p-[18px]">
              <span className="flex size-[50px] shrink-0 items-center justify-center rounded-[15.625px]">
                <AccountAvatar account={current} className="size-[42.188px]" radius="rounded-[11.18px]" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1 text-[#212121] dark:text-zinc-100">
                <span className="truncate text-[18px] font-semibold leading-[22px]">{current.name}</span>
                <span className="truncate text-[13px] font-light leading-4">{current.email}</span>
              </span>
              <button
                type="button"
                aria-expanded={accountsOpen}
                aria-controls="account-sheet-accounts"
                aria-label={t(accountsOpen ? "userAccount.hideAccounts" : "userAccount.showAccounts")}
                onClick={() => setAccountsOpen((value) => !value)}
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#f6f6f8] text-[#212121] outline-none focus-visible:ring-2 focus-visible:ring-primary dark:bg-zinc-800 dark:text-zinc-100"
              >
                <ChevronUpGlyph
                  className={cn("transition-transform duration-200 motion-reduce:transition-none", !accountsOpen && "rotate-180")}
                />
              </button>
            </div>

            <div id="account-sheet-accounts" hidden={!accountsOpen} className={cn("w-full flex-col", accountsOpen && "flex")}>
              {others.map((account) => (
                <div key={account.id} className="flex w-full flex-col">
                  <span className={DIVIDER} />
                  <a
                    href={account.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={close}
                    className={cn("flex h-16 w-full items-center gap-[14px] px-[18px]", ROW_FOCUS)}
                  >
                    <AccountAvatar account={account} className="size-10" radius="rounded-[10.6px]" />
                    <span className="flex min-w-0 flex-1 flex-col gap-[3px] text-[#212121] dark:text-zinc-100">
                      <span className="truncate text-[15px] leading-[18px]">{account.name}</span>
                      <span className="truncate text-[12px] font-light leading-[15px]">{account.email}</span>
                    </span>
                  </a>
                </div>
              ))}
              <span className={DIVIDER} />
              <a
                href={addAccountHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={close}
                className={cn("flex h-[60px] w-full items-center gap-[14px] px-[18px] text-[#212121] dark:text-zinc-100", ROW_FOCUS)}
              >
                <span className="flex size-[30px] shrink-0 items-center justify-center rounded-full bg-[#f6f6f8] dark:bg-zinc-800">
                  <PlusGlyph />
                </span>
                <span className="min-w-0 flex-1 truncate text-[15px] leading-[18px]">
                  {t("userAccount.addAnotherAccountRow")}
                </span>
              </a>
            </div>
          </div>

          <div className={CARD}>
            {settingsHref ? (
              <a href={settingsHref} onClick={onSettingsClick} className={cn("block w-full", ROW_FOCUS)}>
                {manageRow}
              </a>
            ) : (
              <button type="button" onClick={onSettingsClick} className={cn("block w-full", ROW_FOCUS)}>
                {manageRow}
              </button>
            )}
          </div>

          <div className={cn(CARD, "p-[14px]")}>
            <NitxAppsGrid authUser={authUser} onSelect={close} />
          </div>

          <div className={CARD}>
            <button type="button" onClick={onSignOut} className={cn("block w-full", ROW_FOCUS)}>
              <ActionRow icon={<SignOutGlyph />} label={t("userAccount.signOut")} className="text-[#f44336]" />
            </button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};

export default AccountSheet;
