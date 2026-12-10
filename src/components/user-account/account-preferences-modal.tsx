"use client";

import React, { useState, useEffect, useId, useMemo } from "react";
import { useParams } from "next/navigation";
import { DrawerDialog } from "../ui/drawer-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { resolveAvatarUrl } from "./avatar-url";
import {
  Globe,
  Sun,
  Moon,
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  User,
  Sliders,
  CreditCard,
  RefreshCw,
  ExternalLink,
  AlertCircle,
  AlertTriangle,
  Sparkles,
  Trash2,
  Loader2,
  Copy,
  Check,
  CheckCircle2,
  Plug,
  Building2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "../../lib/utils";
import { useNitxUiTranslation } from "../../i18n/nitxuilib";
import { getSharedApiClient } from "../../lib/api-client";
import { getErrorStatus } from "../../lib/api-errors";
import {
  DELETE_ACCOUNT_CONFIRM_PATH,
  DELETE_ACCOUNT_REQUEST_PATH,
  DELETE_ACCOUNT_SIGN_OUT_DELAY_MS,
  deleteAccountErrorMessage,
  deletedAccountSignOutUrl,
  isCompleteDeleteAccountCode,
  isDeleteAccountCodeAlreadySent,
} from "./delete-account";
import { Skeleton } from "../ui/skeleton";
import MembersAndNumbers from "../spaces/MembersAndNumbers";
import { resolveSpaceRole } from "../spaces/member-role-config";
import { getSpaceImageUrl } from "../space-selector/lib/space-avatar-utils";
import {
  getSpaceSettingsId,
  resolveSpaceSettingsName,
  withSpaceImage,
  type SavedSpaceName,
  type SpaceSettingsConfig,
} from "./space-settings";

export type SettingsSectionKey = "profile" | "preferences" | "space" | "plan" | "mcp";

/**
 * Height of the desktop detail panel: what the Connect to MCP section needs, so
 * the modal keeps one height whichever section is open, with or without MCP.
 */
const SETTINGS_PANEL_HEIGHT_PX = 736;

export type McpAppTabKey = "claude" | "chatgpt" | "claude-code" | "cursor" | "codex";

export interface McpConnectedApp {
  id: string;
  name: string;
  appType?: McpAppTabKey | string;
  scope?: string;
  lastUsed?: string;
  status?: "connected" | "disconnected";
}

export interface UpdateBasicInfoPayload {
  language?: string;
  display_mode?: 0 | 1 | 2;
  name?: string;
  last_name?: string;
}

export interface DeleteAccountPayload {
  /** Verification code when the host requires email OTP confirmation. */
  code?: string;
}

/** Host-owned data state for one settings section. */
export interface SettingsSectionStatus {
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

export interface AccountPreferencesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  authUser?: string | number;
  user?: {
    name?: string;
    /**
     * First and last name are edited separately, matching the
     * update-basic-info contract. Pass them when the host has them (the
     * session carries `name` and `last_name`). When only `name` is given the
     * modal splits it on the first space to pre-fill the fields, so editing
     * is available on every product, not just those with a user-info fetch.
     */
    firstName?: string;
    lastName?: string;
    email?: string;
    imageUrl?: string | null;
    phone?: string;
  };
  sectionStatus?: Partial<Record<SettingsSectionKey, SettingsSectionStatus>>;
  plan?: {
    name?: string;
    badgeText?: string;
    nextPayment?: string;
    usedCredits?: number;
    totalCredits?: number;
    availableCredits?: number;
  };
  showPlan?: boolean;
  platform?: "studio" | "my-nitx" | "signage" | string;
  language?: string;
  onLanguageChange?: (language: string) => void;
  theme?: "light" | "dark" | "system";
  onThemeChange?: (theme: "light" | "dark" | "system") => void;
  onManageAccount?: () => void;
  myNitxUrl?: string;
  apiUrl?: string;
  apiClient?: any;
  onUpdateUser?: (payload: UpdateBasicInfoPayload) => Promise<unknown>;
  /** Whether to show the Delete My Account entry in settings (defaults to true when user data is present). */
  showDeleteAccount?: boolean;
  /** Whether the confirmation flow requires a verification code before deleting. */
  requiresDeleteVerificationCode?: boolean;
  /** Optional handler to send/resend an account-deletion verification code. */
  onRequestDeleteAccountCode?: () => Promise<unknown>;
  /** Host-owned handler that executes account deletion and handles session cleanup/redirect. */
  onDeleteAccount?: (payload?: DeleteAccountPayload) => Promise<unknown>;
  /** Whether to show the Connect to MCP section (defaults to true). */
  showMcp?: boolean;
  /** MCP connector endpoint URL (defaults to "https://mcp.nitx.io/mcp"). */
  mcpUrl?: string;
  /** MCP server key used in CLI/JSON snippets (defaults to "nitx-studio"). */
  mcpServerName?: string;
  /** Documentation link for full MCP setup guide. */
  mcpDocsUrl?: string;
  /** Starter prompt copied by the "Copy starter prompt" actions. */
  mcpStarterPrompt?: string;
  /** Connected AI apps displayed in the Connected apps card. */
  connectedMcpApps?: McpConnectedApp[];
  /** Optional handler to disconnect a connected AI app. */
  onDisconnectMcpApp?: (appId: string) => Promise<unknown>;
  /** Optional handler when clicking "Start creating" in the Claude tab. */
  onMcpStartCreating?: (app: McpAppTabKey) => void;
  /**
   * Shows the Space Settings section for the dashboard's selected space: its
   * image and name, then its members and invitations. Pass the values the
   * dashboard gives SpaceSelector. Left out, the section is hidden. Loading and
   * load errors for the space go through `sectionStatus.space`.
   */
  spaceSettings?: SpaceSettingsConfig;
}

function getSessionTokenFromCookie(): string | null {
  if (typeof document === "undefined") return null;
  const cookieNames = [
    "session",
    "sessions",
    "sessions-dev",
    "token",
    "access_token",
    "auth_token",
  ];
  for (const name of cookieNames) {
    const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
    if (match) {
      try {
        const decoded = decodeURIComponent(match[1]);
        if (decoded.startsWith("[") || decoded.startsWith("{")) {
          const parsed = JSON.parse(decoded);
          const arr = Array.isArray(parsed) ? parsed : [parsed];
          for (const item of arr) {
            if (item?.access_token) return item.access_token;
            if (item?.token) return item.token;
          }
        } else if (decoded.length > 20 && !decoded.includes(" ")) {
          return decoded;
        }
      } catch {}
    }
  }
  return null;
}

function getTokenFromStorage(): string | null {
  if (typeof window === "undefined") return null;
  try {
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key) {
        const val = sessionStorage.getItem(key);
        if (val) {
          if (val.startsWith("{") || val.startsWith("[")) {
            const parsed = JSON.parse(val);
            if (parsed?.access_token) return parsed.access_token;
            if (parsed?.state?.auth?.access_token) return parsed.state.auth.access_token;
            if (parsed?.auth?.access_token) return parsed.auth.access_token;
          } else if (key.toLowerCase().includes("token") && val.length > 20) {
            return val;
          }
        }
      }
    }
  } catch {}

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key) {
        const val = localStorage.getItem(key);
        if (val) {
          if (val.startsWith("{") || val.startsWith("[")) {
            const parsed = JSON.parse(val);
            if (parsed?.access_token) return parsed.access_token;
            if (parsed?.state?.auth?.access_token) return parsed.state.auth.access_token;
            if (parsed?.state?.sessions) {
              for (const s of parsed.state.sessions) {
                if (s?.access_token) return s.access_token;
              }
            }
          } else if (key.toLowerCase().includes("token") && val.length > 20) {
            return val;
          }
        }
      }
    }
  } catch {}

  return null;
}

export const displayModeToTheme = (
  displayMode: unknown
): "light" | "dark" | "system" => {
  if (displayMode === 1) return "light";
  if (displayMode === 2) return "dark";
  return "system";
};

export const themeToDisplayMode = (
  theme: "light" | "dark" | "system"
): 0 | 1 | 2 => {
  if (theme === "light") return 1;
  if (theme === "dark") return 2;
  return 0;
};

export function cookieDomain(): string {
  if (typeof window === "undefined") return "";
  const host = window.location.hostname;
  if (host === "localhost" || host === "127.0.0.1") return "";
  if (host.endsWith(".nitx.app")) return "domain=.nitx.app;";
  if (host.endsWith(".nitx.io")) return "domain=.nitx.io;";
  if (host.endsWith(".nitx.local")) return "domain=.nitx.local;";
  return "";
}

export function readThemeCookie(): "light" | "dark" | "system" | null {
  if (typeof document === "undefined") return null;
  const m = document.cookie.match(/(?:^|;\s*)nitx-theme=([^;]+)/);
  return m ? (decodeURIComponent(m[1]) as "light" | "dark" | "system") : null;
}

export function writeThemeCookie(theme: "light" | "dark" | "system") {
  const domainStr = cookieDomain();
  document.cookie = `nitx-theme=${theme}; path=/; max-age=31536000; ${domainStr} samesite=lax`;
  try {
    localStorage.setItem("nitx-theme", theme);
    localStorage.setItem("theme", theme);
  } catch {}
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("nitx-theme-change", { detail: theme })
    );
  }
}

export function readLanguageCookie(): "ar" | "en" | null {
  if (typeof document === "undefined") return null;
  const m = document.cookie.match(/(?:^|;\s*)(?:nitx-language|nitx-lang)=([^;]+)/);
  if (!m) return null;
  const lang = decodeURIComponent(m[1]);
  return lang === "ar" || lang === "en" ? lang : null;
}

export function writeLanguageCookie(lang: string) {
  const domainStr = cookieDomain();
  document.cookie = `nitx-language=${lang}; path=/; max-age=31536000; ${domainStr} samesite=lax`;
  document.cookie = `nitx-lang=${lang}; path=/; max-age=31536000; ${domainStr} samesite=lax`;
  try {
    localStorage.setItem("nitx-language", lang);
    localStorage.setItem("i18nextLng", lang);
  } catch {}
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("nitx-language-change", { detail: lang })
    );
  }
}

/**
 * Splits a joined display name into first and last name on the first space.
 * Used only when the host did not supply them separately; the user sees both
 * fields pre-filled and can correct the split before saving.
 */
export function splitDisplayName(name?: string | null): {
  firstName: string;
  lastName: string;
} {
  const trimmed = (name ?? "").trim().replace(/\s+/g, " ");
  if (!trimmed) return { firstName: "", lastName: "" };
  const spaceAt = trimmed.indexOf(" ");
  if (spaceAt === -1) return { firstName: trimmed, lastName: "" };
  return {
    firstName: trimmed.slice(0, spaceAt),
    lastName: trimmed.slice(spaceAt + 1),
  };
}

export async function callUpdateBasicInfo(
  payload: UpdateBasicInfoPayload,
  options?: {
    apiClient?: any;
    apiUrl?: string;
    onUpdateUser?: (payload: UpdateBasicInfoPayload) => Promise<unknown>;
  }
): Promise<any> {
  if (options?.onUpdateUser) {
    return await options.onUpdateUser(payload);
  }

  return await postToNitxApi("/api/user-info/update-basic-info", payload, options);
}

/**
 * POSTs to the Nitx API the way the host does: through its axios client when
 * one is shared, otherwise with fetch against NEXT_PUBLIC_API_URL. A failed
 * fetch throws an error that carries the HTTP status.
 */
async function postToNitxApi(
  path: string,
  payload?: unknown,
  options?: { apiClient?: any; apiUrl?: string }
): Promise<any> {
  const client = options?.apiClient || getSharedApiClient();
  if (client && typeof client.post === "function") {
    return await client.post(path, payload);
  }

  const rawBaseUrl =
    options?.apiUrl ||
    (typeof process !== "undefined" ? process.env.NEXT_PUBLIC_API_URL : undefined);

  let baseUrl = rawBaseUrl || "";
  if (!baseUrl && typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host.includes(".dev.") || host === "localhost" || host === "127.0.0.1") {
      baseUrl = "https://api.dev.nitx.app";
    } else if (host.endsWith(".nitx.app")) {
      baseUrl = "https://api.nitx.app";
    } else if (host.endsWith(".nitx.io")) {
      baseUrl = "https://api.nitx.io";
    } else {
      baseUrl = "https://api.dev.nitx.app";
    }
  }

  const endpoint = `${baseUrl ? baseUrl.replace(/\/$/, "") : ""}${path}`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
    "X-Requested-With": "XMLHttpRequest",
  };

  const detectedToken =
    client?.defaults?.headers?.common?.["Authorization"] ||
    (typeof window !== "undefined" && (
      (window as any).__NITX_AUTH_TOKEN__ ||
      (window as any).__NITX_API_CLIENT__?.defaults?.headers?.common?.["Authorization"] ||
      (window as any).axios?.defaults?.headers?.common?.["Authorization"]
    )) ||
    getSessionTokenFromCookie() ||
    getTokenFromStorage();

  if (detectedToken) {
    headers["Authorization"] = detectedToken.startsWith("Bearer ")
      ? detectedToken
      : `Bearer ${detectedToken}`;
  }

  const res = await fetch(endpoint, {
    method: "POST",
    headers,
    credentials: "include",
    body: payload === undefined ? undefined : JSON.stringify(payload),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => null);
    throw Object.assign(
      new Error(errorData?.message || `Request failed with status ${res.status}`),
      { status: res.status }
    );
  }

  return await res.json().catch(() => ({}));
}

export function AccountPreferencesModal({
  open,
  onOpenChange,
  authUser,
  user,
  plan,
  showPlan,
  platform,
  language: controlledLanguage,
  onLanguageChange,
  theme: controlledTheme,
  onThemeChange,
  onManageAccount,
  myNitxUrl,
  apiUrl,
  apiClient,
  onUpdateUser,
  showDeleteAccount,
  requiresDeleteVerificationCode,
  onRequestDeleteAccountCode,
  onDeleteAccount,
  showMcp = true,
  mcpUrl = "https://mcp.nitx.io/mcp",
  mcpServerName = "nitx-studio",
  mcpDocsUrl = "https://docs.nitx.io/mcp",
  mcpStarterPrompt,
  connectedMcpApps = [],
  onDisconnectMcpApp,
  onMcpStartCreating,
  sectionStatus,
  spaceSettings,
}: AccountPreferencesModalProps) {
  let params: any = null;
  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    params = useParams();
  } catch {
    params = null;
  }

  const { i18n } = useNitxUiTranslation();
  const [internalLanguage, setInternalLanguage] = useState<string>("en");
  const [internalTheme, setInternalTheme] = useState<"light" | "dark" | "system">("system");
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Active section: on mobile null represents the section list; on desktop defaults to "profile"
  const [activeSection, setActiveSection] = useState<SettingsSectionKey | null>(null);

  // In-modal profile editing state. Hosts without a user-info fetch only
  // have the joined display name, so derive first/last from it.
  const initialFirstName =
    user?.firstName ?? splitDisplayName(user?.name).firstName;
  const initialLastName =
    user?.lastName ?? splitDisplayName(user?.name).lastName;
  const [isEditingName, setIsEditingName] = useState(false);
  const [firstNameInput, setFirstNameInput] = useState(initialFirstName);
  const [lastNameInput, setLastNameInput] = useState(initialLastName);
  // Name shown after a successful save, until the host passes fresh user data
  const [savedUserName, setSavedUserName] = useState<string | null>(null);
  const [isSavingName, setIsSavingName] = useState(false);

  // Errors raised inside the modal (saves); host data errors arrive through sectionStatus
  const [sectionErrors, setSectionErrors] = useState<Partial<Record<SettingsSectionKey, string | null>>>({});
  const [failedPreference, setFailedPreference] = useState<
    { kind: "language"; value: string } | { kind: "theme"; value: "light" | "dark" } | null
  >(null);
  const nameFieldId = useId();
  const deleteFieldId = useId();

  // Delete My Account flow state
  const [isDeleteFlowOpen, setIsDeleteFlowOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleteCodeInput, setDeleteCodeInput] = useState("");
  const [isSendingDeleteCode, setIsSendingDeleteCode] = useState(false);
  const [deleteCodeSent, setDeleteCodeSent] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteAccountError, setDeleteAccountError] = useState<string | null>(null);
  const [isAccountDeleted, setIsAccountDeleted] = useState(false);

  // Connect to MCP section state
  const [activeMcpTab, setActiveMcpTab] = useState<McpAppTabKey>("claude");
  const [copiedMcpKey, setCopiedMcpKey] = useState<string | null>(null);
  const [disconnectingAppId, setDisconnectingAppId] = useState<string | null>(null);
  const [mcpError, setMcpError] = useState<string | null>(null);
  const mcpTabId = useId();

  // Space Settings: the name saved here, shown until the host passes the space again
  const [savedSpaceName, setSavedSpaceName] = useState<SavedSpaceName | null>(null);

  useEffect(() => {
    setFirstNameInput(initialFirstName);
    setLastNameInput(initialLastName);
    setSavedUserName(null);
  }, [initialFirstName, initialLastName]);

  useEffect(() => {
    setMounted(true);
    if (typeof document !== "undefined") {
      const cookieLang = readLanguageCookie();
      const docLang =
        cookieLang ||
        document.documentElement.lang ||
        (document.documentElement.getAttribute("dir") === "rtl" ? "ar" : "en");
      if (docLang === "ar" || docLang === "en") {
        setInternalLanguage(docLang);
      }
      const cookieTheme = readThemeCookie();
      if (cookieTheme) {
        setInternalTheme(cookieTheme);
      } else if (document.documentElement.classList.contains("dark")) {
        setInternalTheme("dark");
      } else {
        setInternalTheme("light");
      }
    }

    const checkMobile = () => {
      if (typeof window !== "undefined") {
        const mobile = window.innerWidth < 768;
        setIsMobile(mobile);
        if (!mobile && activeSection === null) {
          setActiveSection("profile");
        }
      }
    };

    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, [activeSection]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleThemeChangeEvt = (e: any) => {
      if (e.detail && (e.detail === "light" || e.detail === "dark" || e.detail === "system")) {
        setInternalTheme(e.detail);
      }
    };
    const handleLangChangeEvt = (e: any) => {
      if (e.detail && (e.detail === "ar" || e.detail === "en")) {
        setInternalLanguage(e.detail);
      }
    };
    window.addEventListener("nitx-theme-change", handleThemeChangeEvt as EventListener);
    window.addEventListener("nitx-language-change", handleLangChangeEvt as EventListener);
    return () => {
      window.removeEventListener("nitx-theme-change", handleThemeChangeEvt as EventListener);
      window.removeEventListener("nitx-language-change", handleLangChangeEvt as EventListener);
    };
  }, []);

  // When modal closes, reset mobile view and transient editing/delete states
  useEffect(() => {
    if (!open) {
      if (isMobile) {
        setActiveSection(null);
      }
      setIsEditingName(false);
      setIsDeleteFlowOpen(false);
      setDeleteConfirmText("");
      setDeleteCodeInput("");
      setDeleteCodeSent(false);
      setDeleteAccountError(null);
      setIsDeletingAccount(false);
      setIsSendingDeleteCode(false);
      setIsAccountDeleted(false);
    }
  }, [open, isMobile]);

  const language = controlledLanguage ?? internalLanguage;
  const isRTL = language === "ar";
  const theme = controlledTheme ?? internalTheme;

  const isDarkActive =
    mounted &&
    (theme === "dark" ||
      (theme === "system" &&
        ((typeof document !== "undefined" &&
          document.documentElement.classList.contains("dark")) ||
          (typeof window !== "undefined" &&
            window.matchMedia("(prefers-color-scheme: dark)").matches))));

  const resolvedAuthUser = authUser ?? params?.auth_user ?? 0;
  const rawMyNitxUrl =
    myNitxUrl ||
    (typeof process !== "undefined" ? process.env.NEXT_PUBLIC_MY_NITX_URL : undefined);
  const isDummyUrl = !rawMyNitxUrl || rawMyNitxUrl === "http://example.com";
  const myNitxBaseUrl = isDummyUrl
    ? typeof window !== "undefined" &&
      (window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1")
      ? "http://localhost:3001"
      : "https://my.nitx.app"
    : rawMyNitxUrl;

  const myNitxDashboardUrl = `${myNitxBaseUrl}/${encodeURIComponent(String(resolvedAuthUser))}`;

  const userName =
    savedUserName ??
    (user?.name ||
      [user?.firstName, user?.lastName].filter(Boolean).join(" "));
  const userEmail = user?.email ?? "";
  // Hosts may pass a bare S3 key (see avatar-url.ts); resolving an already
  // absolute URL is a no-op.
  const userImage = resolveAvatarUrl(user?.imageUrl) ?? null;
  const hasUser = Boolean(userName || userEmail);
  // Editable on every product: either the host supplied first/last name, or
  // a display name exists to split. Saving falls back to the shared API
  // client / NEXT_PUBLIC_API_URL when the host passes no onUpdateUser.
  const canEditName =
    user?.firstName !== undefined || Boolean(user?.name?.trim());

  const planName = plan?.name;
  const planBadge = plan?.badgeText;
  const nextPaymentDate = plan?.nextPayment;

  const totalCredits = plan?.totalCredits;
  const usedCredits = plan?.usedCredits;
  const availableCredits = plan?.availableCredits;
  const hasPlanData = Boolean(
    planName || availableCredits !== undefined || usedCredits !== undefined
  );

  const usagePercentage =
    totalCredits && usedCredits !== undefined
      ? Math.min(100, Math.max(0, Math.round((usedCredits / totalCredits) * 100)))
      : null;

  const isStudioEnv = (() => {
    if (platform) {
      return platform.toLowerCase() === "studio";
    }
    if (typeof window !== "undefined") {
      const host = window.location.hostname.toLowerCase();
      const pathname = window.location.pathname.toLowerCase();
      const port = window.location.port;

      if (["3001", "3002", "3004", "3005", "3006"].includes(port)) {
        return false;
      }
      if (port === "3003") {
        return true;
      }

      if (
        host.includes("my.") ||
        host.includes("signage") ||
        host.includes("publisher") ||
        host.includes("ads") ||
        host.includes("reach") ||
        host.includes("nexus") ||
        pathname.includes("/publisher") ||
        pathname.includes("/signage") ||
        pathname.includes("/ads") ||
        pathname.includes("/reach")
      ) {
        return false;
      }

      if (host.includes("studio") || pathname.includes("/studio")) {
        return true;
      }
    }

    if (typeof document !== "undefined" && document.title) {
      const title = document.title.toLowerCase();
      if (
        title.includes("publisher") ||
        title.includes("signage") ||
        title.includes("ads") ||
        title.includes("my nitx") ||
        title.includes("reach")
      ) {
        return false;
      }
      if (title.includes("studio")) {
        return true;
      }
    }

    return false;
  })();

  const isStudio = isStudioEnv;

  const shouldShowPlan =
    showPlan !== undefined
      ? Boolean(showPlan)
      : platform === "studio"
      ? true
      : isStudio && Boolean(plan);

  const platformDisplayName =
    platform === "studio"
      ? "Nitx Studio"
      : platform === "my-nitx"
      ? "My Nitx"
      : platform === "signage"
      ? "Nitx Signage"
      : platform === "publisher"
      ? "Nitx Publisher"
      : platform === "ads"
      ? "Nitx Ads"
      : isStudio
      ? "Nitx Studio"
      : "Nitx";

  const initials =
    userName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || userEmail.charAt(0).toUpperCase();

  const handleLanguageChange = async (value: string) => {
    const prevLang = internalLanguage;
    setInternalLanguage(value);
    writeLanguageCookie(value);

    if (onLanguageChange) {
      onLanguageChange(value);
    }
    if (i18n?.changeLanguage) {
      i18n.changeLanguage(value);
    }
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("dir", value === "ar" ? "rtl" : "ltr");
      document.documentElement.setAttribute("lang", value);
    }

    setSectionErrors((prev) => ({ ...prev, preferences: null }));
    setFailedPreference(null);

    try {
      await callUpdateBasicInfo(
        { language: value },
        { apiClient, apiUrl, onUpdateUser }
      );
    } catch (error) {
      setFailedPreference({ kind: "language", value });
      setSectionErrors((prev) => ({
        ...prev,
        preferences:
          value === "ar"
            ? "تعذر حفظ اللغة. تمت استعادة الإعداد السابق."
            : "Could not save your language. Your previous setting is back.",
      }));
      console.error("Failed to update language:", error);
      setInternalLanguage(prevLang);
      writeLanguageCookie(prevLang);
      if (onLanguageChange) {
        onLanguageChange(prevLang);
      }
      if (i18n?.changeLanguage) {
        i18n.changeLanguage(prevLang);
      }
      if (typeof document !== "undefined") {
        document.documentElement.setAttribute("dir", prevLang === "ar" ? "rtl" : "ltr");
        document.documentElement.setAttribute("lang", prevLang);
      }
      toast.error(
        value === "ar"
          ? "فشل تحديث اللغة. تمت استعادة الإعداد السابق."
          : "Failed to update language. Reverted to previous setting."
      );
    }
  };

  const handleThemeChange = async (newTheme: "light" | "dark") => {
    const prevTheme = internalTheme;
    setInternalTheme(newTheme);
    writeThemeCookie(newTheme);

    if (onThemeChange) {
      onThemeChange(newTheme);
    }
    if (typeof document !== "undefined") {
      if (newTheme === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    }

    setSectionErrors((prev) => ({ ...prev, preferences: null }));
    setFailedPreference(null);

    try {
      const displayMode = themeToDisplayMode(newTheme);
      await callUpdateBasicInfo(
        { display_mode: displayMode },
        { apiClient, apiUrl, onUpdateUser }
      );
    } catch (error) {
      setFailedPreference({ kind: "theme", value: newTheme });
      setSectionErrors((prev) => ({
        ...prev,
        preferences:
          language === "ar"
            ? "تعذر حفظ المظهر. تمت استعادة الإعداد السابق."
            : "Could not save your theme. Your previous setting is back.",
      }));
      console.error("Failed to update appearance mode:", error);
      setInternalTheme(prevTheme);
      writeThemeCookie(prevTheme);
      if (onThemeChange) {
        onThemeChange(prevTheme);
      }
      if (typeof document !== "undefined") {
        if (prevTheme === "dark") {
          document.documentElement.classList.add("dark");
        } else {
          document.documentElement.classList.remove("dark");
        }
      }
      toast.error(
        language === "ar"
          ? "فشل تحديث المظهر. تمت استعادة الإعداد السابق."
          : "Failed to update appearance mode. Reverted to previous setting."
      );
    }
  };

  const retryFailedPreference = () => {
    if (!failedPreference) return;
    if (failedPreference.kind === "language") {
      handleLanguageChange(failedPreference.value);
    } else {
      handleThemeChange(failedPreference.value);
    }
  };

  const handleSaveName = async () => {
    const firstName = firstNameInput.trim();
    const lastName = lastNameInput.trim();
    if (!firstName) {
      setSectionErrors((prev) => ({
        ...prev,
        profile: isRTL ? "الرجاء إدخال الاسم الأول" : "Please enter your first name.",
      }));
      return;
    }

    setIsSavingName(true);
    setSectionErrors((prev) => ({ ...prev, profile: null }));

    try {
      await callUpdateBasicInfo(
        { name: firstName, last_name: lastName },
        { apiClient, apiUrl, onUpdateUser }
      );
      setSavedUserName([firstName, lastName].filter(Boolean).join(" "));
      setIsEditingName(false);
      // Let the host refresh its account list / session without needing an
      // onUpdateUser prop (same pattern as "nitx-language-change").
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("nitx-user-updated", {
            detail: { name: firstName, last_name: lastName },
          })
        );
      }
      toast.success(isRTL ? "تم تحديث الاسم بنجاح" : "Name updated successfully");
    } catch (err) {
      console.error("Failed to save name:", err);
      setSectionErrors((prev) => ({
        ...prev,
        profile: isRTL ? "فشل حفظ التغييرات. يرجى إعادة المحاولة." : "Failed to save changes. Please try again.",
      }));
      toast.error(isRTL ? "تعذر حفظ الاسم" : "Could not save name");
    } finally {
      setIsSavingName(false);
    }
  };

  const handleManageAccountClick = (e?: React.MouseEvent) => {
    if (onManageAccount) {
      e?.preventDefault();
      onManageAccount();
      return;
    }
    if (typeof window !== "undefined") {
      window.location.href = myNitxDashboardUrl;
    }
  };

  const shouldShowDeleteAccount = (showDeleteAccount ?? true) && hasUser;
  // A host that passes onDeleteAccount owns the flow. Without it the modal
  // calls the backend itself, which always asks for an emailed code.
  const usesBuiltInDeletion = !onDeleteAccount;
  const canRequestDeleteCode = Boolean(onRequestDeleteAccountCode) || usesBuiltInDeletion;
  const needsDeleteCode = Boolean(
    requiresDeleteVerificationCode || onRequestDeleteAccountCode || usesBuiltInDeletion
  );
  const trimmedDeleteConfirm = deleteConfirmText.trim();
  const isDeletePhraseValid =
    trimmedDeleteConfirm.toLowerCase() === "delete" ||
    trimmedDeleteConfirm === "حذف";
  const isDeleteCodeValid =
    !needsDeleteCode ||
    (usesBuiltInDeletion
      ? isCompleteDeleteAccountCode(deleteCodeInput)
      : deleteCodeInput.trim().length >= 4);
  const canConfirmDelete =
    isDeletePhraseValid && isDeleteCodeValid && !isDeletingAccount && !isAccountDeleted;

  const openDeleteFlow = () => {
    setDeleteAccountError(null);
    setIsDeleteFlowOpen(true);
  };

  const resetDeleteFlow = () => {
    if (isDeletingAccount || isAccountDeleted) return;
    setIsDeleteFlowOpen(false);
    setDeleteConfirmText("");
    setDeleteCodeInput("");
    setDeleteCodeSent(false);
    setDeleteAccountError(null);
  };

  const handleRequestDeleteCode = async () => {
    if (isSendingDeleteCode || isDeletingAccount || isAccountDeleted) return;
    if (!canRequestDeleteCode) {
      setDeleteAccountError(
        isRTL
          ? "إرسال رمز التحقق غير متاح حاليا. يرجى المحاولة لاحقا."
          : "Sending a verification code is not available right now. Please try again later."
      );
      return;
    }

    setIsSendingDeleteCode(true);
    setDeleteAccountError(null);
    try {
      if (onRequestDeleteAccountCode) {
        await onRequestDeleteAccountCode();
      } else {
        try {
          await postToNitxApi(DELETE_ACCOUNT_REQUEST_PATH, undefined, { apiClient, apiUrl });
        } catch (err) {
          const status = getErrorStatus(err);
          // A code from the last 5 minutes is still in the inbox and still works.
          if (isDeleteAccountCodeAlreadySent("request", status)) setDeleteCodeSent(true);
          throw new Error(deleteAccountErrorMessage("request", status, isRTL));
        }
      }
      setDeleteCodeSent(true);
      toast.success(
        isRTL
          ? "تم إرسال رمز التحقق إلى بريدك الإلكتروني."
          : "Verification code sent to your email."
      );
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : isRTL
          ? "تعذر إرسال رمز التحقق. يرجى المحاولة مرة أخرى."
          : "Could not send verification code. Please try again.";
      setDeleteAccountError(msg);
      toast.error(msg);
    } finally {
      setIsSendingDeleteCode(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    if (!canConfirmDelete) return;

    setIsDeletingAccount(true);
    setDeleteAccountError(null);
    try {
      if (onDeleteAccount) {
        await onDeleteAccount(
          needsDeleteCode ? { code: deleteCodeInput.trim() } : undefined
        );
      } else {
        try {
          await postToNitxApi(
            DELETE_ACCOUNT_CONFIRM_PATH,
            { code: deleteCodeInput.trim() },
            { apiClient, apiUrl }
          );
        } catch (err) {
          setDeleteCodeInput("");
          throw new Error(
            deleteAccountErrorMessage("confirm", getErrorStatus(err), isRTL)
          );
        }
        // The account and every session are gone. Show that, then leave
        // through Auth's sign out, which drops this account from the cookie.
        setIsAccountDeleted(true);
        window.setTimeout(() => {
          window.location.assign(
            deletedAccountSignOutUrl(
              process.env.NEXT_PUBLIC_AUTH_URL,
              authUser,
              window.location.pathname
            )
          );
        }, DELETE_ACCOUNT_SIGN_OUT_DELAY_MS);
      }
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : isRTL
          ? "تعذر حذف الحساب. يرجى المحاولة مرة أخرى."
          : "Could not delete your account. Please try again.";
      setDeleteAccountError(msg);
      toast.error(msg);
    } finally {
      setIsDeletingAccount(false);
    }
  };

  const settingsSpace = spaceSettings?.activeSpace ?? null;
  const settingsSpaceId = getSpaceSettingsId(settingsSpace);
  const hasSettingsSpace = Boolean(spaceSettings?.api && settingsSpaceId);
  const shouldShowSpace = Boolean(
    spaceSettings && (hasSettingsSpace || sectionStatus?.space),
  );

  // Section configs for navigation
  const sections = useMemo(() => {
    const list: Array<{
      key: SettingsSectionKey;
      title: string;
      titleAr: string;
      description: string;
      descriptionAr: string;
      icon: React.ReactNode;
    }> = [
      {
        key: "profile",
        title: "Profile & Account",
        titleAr: "الملف والحساب",
        description: `Your personal identity in ${platformDisplayName}`,
        descriptionAr: `معلومات حسابك في ${platformDisplayName}`,
        icon: <User className="size-4 shrink-0 text-zinc-700 dark:text-zinc-300" />,
      },
      {
        key: "preferences",
        title: "General Preferences",
        titleAr: "التفضيلات العامة",
        description: "Language and appearance settings",
        descriptionAr: "إعدادات اللغة ومظهر الواجهة",
        icon: <Sliders className="size-4 shrink-0 text-zinc-700 dark:text-zinc-300" />,
      },
    ];

    if (shouldShowSpace) {
      list.push({
        key: "space",
        title: "Space Settings",
        titleAr: "إعدادات المساحة",
        description: "Name, image and members of this space",
        descriptionAr: "اسم المساحة وصورتها وأعضاؤها",
        icon: <Building2 className="size-4 shrink-0 text-zinc-700 dark:text-zinc-300" />,
      });
    }

    if (shouldShowPlan) {
      list.push({
        key: "plan",
        title: "Current Plan",
        titleAr: "الخطة الحالية",
        description: "Subscription credits and quota details",
        descriptionAr: "تفاصيل الاشتراك والرصيد المتبقي",
        icon: <CreditCard className="size-4 shrink-0 text-zinc-700 dark:text-zinc-300" />,
      });
    }

    if (showMcp) {
      list.push({
        key: "mcp",
        title: "Connect to MCP",
        titleAr: "الاتصال بـ MCP",
        description: `Use ${platformDisplayName} from your AI app`,
        descriptionAr: `استخدم ${platformDisplayName} من تطبيق الذكاء الاصطناعي`,
        icon: <Plug className="size-4 shrink-0 text-zinc-700 dark:text-zinc-300" />,
      });
    }

    return list;
  }, [shouldShowPlan, shouldShowSpace, showMcp, platformDisplayName]);

  // Modal Title calculation
  const modalTitle = useMemo(() => {
    if (isMobile) {
      if (isDeleteFlowOpen) {
        return isRTL ? "حذف حسابي" : "Delete My Account";
      }
      if (activeSection === null) {
        return isRTL ? "الإعدادات العامة" : "General Settings";
      }
      const section = sections.find((s) => s.key === activeSection);
      return section ? (isRTL ? section.titleAr : section.title) : (isRTL ? "الإعدادات" : "Settings");
    }
    return isRTL ? "الإعدادات العامة" : "General Settings";
  }, [isMobile, isDeleteFlowOpen, activeSection, sections, isRTL]);

  // Back handler for mobile drawer
  const handleBack = isMobile && isDeleteFlowOpen
    ? resetDeleteFlow
    : isMobile && activeSection !== null
    ? () => {
        setActiveSection(null);
        setIsEditingName(false);
      }
    : undefined;

  const renderErrorBanner = (message: string, onRetry?: () => void) => (
    <div
      role="alert"
      className="p-3 rounded-[12px] bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 flex items-center justify-between gap-3 text-xs sm:text-sm text-red-700 dark:text-red-300"
    >
      <div className="flex items-center gap-2 min-w-0">
        <AlertCircle className="size-4 shrink-0" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="font-medium underline hover:text-red-900 dark:hover:text-red-100 flex items-center gap-1 shrink-0 cursor-pointer rounded-[6px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
        >
          <RefreshCw className="size-3" />
          <span>{isRTL ? "إعادة المحاولة" : "Retry"}</span>
        </button>
      )}
    </div>
  );

  // Loading and load-error states come from the host, which owns the section's data.
  // Returns null when the section has data to show.
  const renderSectionStatus = (key: SettingsSectionKey, hasData: boolean) => {
    const status = sectionStatus?.[key];
    if (status?.loading && !hasData) {
      return (
        <div
          aria-busy="true"
          aria-label={isRTL ? "جاري التحميل" : "Loading"}
          className="flex flex-col gap-4 p-5 sm:p-6 bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800/90 rounded-[16px] sm:rounded-[20px] corner-squircle"
        >
          <div className="flex items-center gap-4">
            <Skeleton className="size-14 rounded-[16px] corner-squircle" />
            <div className="flex flex-col gap-2 flex-1">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-56 max-w-full" />
            </div>
          </div>
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      );
    }
    if (status?.error && !hasData) {
      return renderErrorBanner(status.error, status.onRetry);
    }
    return null;
  };

  const renderEmptyState = (message: string) => (
    <div className="p-8 text-center bg-white dark:bg-zinc-900 rounded-[16px] sm:rounded-[20px] corner-squircle border border-zinc-200/90 dark:border-zinc-800/90">
      <p className="text-sm text-zinc-500 dark:text-zinc-400">{message}</p>
    </div>
  );

  // Render detail contents for Profile
  const renderProfileDetail = () => {
    const statusView = renderSectionStatus("profile", hasUser);
    if (statusView) return statusView;
    if (!hasUser) {
      return renderEmptyState(
        isRTL ? "لا تتوفر بيانات الحساب حاليا" : "Your account details are not available right now."
      );
    }

    const error = sectionErrors.profile;
    const loadError = sectionStatus?.profile?.error;

    return (
      <div className="flex flex-col gap-5">
        {loadError && renderErrorBanner(loadError, sectionStatus?.profile?.onRetry)}
        {error && renderErrorBanner(error, isEditingName ? handleSaveName : undefined)}

        {/* User Card */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800/90 rounded-[16px] sm:rounded-[20px] corner-squircle p-5 sm:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
            <div className="flex items-center gap-4">
              <Avatar className="size-14 sm:size-16 !rounded-[16px] sm:!rounded-[18px] corner-squircle overflow-hidden shrink-0 border border-black/5 dark:border-white/10">
                {userImage && <AvatarImage src={userImage} alt={userName} className="!rounded-[16px]" />}
                <AvatarFallback className="!rounded-none bg-[#183EC2] text-white font-semibold text-lg flex items-center justify-center">
                  {initials}
                </AvatarFallback>
              </Avatar>

              <div className="flex flex-col min-w-0">
                <span className="text-base sm:text-lg font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                  {userName}
                </span>
                {userEmail && (
                  <span className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                    {userEmail}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* In-Modal Account Detail Fields */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800/90 rounded-[16px] sm:rounded-[20px] corner-squircle divide-y divide-zinc-200/80 dark:divide-zinc-800/80 shadow-[0_1px_2px_rgba(0,0,0,0.02)] overflow-hidden">
          <div className="p-4 sm:px-6 sm:py-4">
            <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {isRTL ? "تفاصيل الحساب" : "Account Details"}
            </h4>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              {isRTL ? "يمكنك تحديث اسمك هنا مباشرة" : "Update your name directly here"}
            </p>
          </div>

          {/* Row: Display Name */}
          {isEditingName ? (
            <form
              className="p-4 sm:px-6 sm:py-4 flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveName();
              }}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor={`${nameFieldId}-first`}
                    className="text-sm font-medium text-zinc-900 dark:text-zinc-100"
                  >
                    {isRTL ? "الاسم الأول" : "First name"}
                  </label>
                  <input
                    id={`${nameFieldId}-first`}
                    type="text"
                    autoComplete="given-name"
                    value={firstNameInput}
                    onChange={(e) => setFirstNameInput(e.target.value)}
                    disabled={isSavingName}
                    required
                    aria-invalid={Boolean(sectionErrors.profile) && !firstNameInput.trim()}
                    className="h-10 px-3 text-base sm:text-sm rounded-[10px] corner-squircle border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                    autoFocus
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor={`${nameFieldId}-last`}
                    className="text-sm font-medium text-zinc-900 dark:text-zinc-100"
                  >
                    {isRTL ? "اسم العائلة" : "Last name"}
                  </label>
                  <input
                    id={`${nameFieldId}-last`}
                    type="text"
                    autoComplete="family-name"
                    value={lastNameInput}
                    onChange={(e) => setLastNameInput(e.target.value)}
                    disabled={isSavingName}
                    className="h-10 px-3 text-base sm:text-sm rounded-[10px] corner-squircle border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFirstNameInput(user?.firstName ?? "");
                    setLastNameInput(user?.lastName ?? "");
                    setSectionErrors((prev) => ({ ...prev, profile: null }));
                    setIsEditingName(false);
                  }}
                  disabled={isSavingName}
                  className="h-10 px-3.5 rounded-[10px] corner-squircle border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  {isRTL ? "إلغاء" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={isSavingName}
                  className="h-10 px-4 rounded-[10px] corner-squircle bg-[#183EC2] text-white text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                >
                  {isSavingName ? (isRTL ? "جاري الحفظ..." : "Saving...") : (isRTL ? "حفظ" : "Save")}
                </button>
              </div>
            </form>
          ) : (
            <div className="p-4 sm:px-6 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="sm:w-36 shrink-0 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                {isRTL ? "الاسم الكامل" : "Full name"}
              </div>
              <div className="flex-1 min-w-0 text-sm text-zinc-800 dark:text-zinc-200 truncate">
                {userName || "-"}
              </div>
              {canEditName && (
                <button
                  type="button"
                  onClick={() => setIsEditingName(true)}
                  aria-label={isRTL ? "تعديل الاسم" : "Edit name"}
                  className="text-sm font-medium text-[#183EC2] dark:text-blue-400 hover:underline shrink-0 cursor-pointer self-start sm:self-center rounded-[6px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  {isRTL ? "تعديل" : "Edit"}
                </button>
              )}
            </div>
          )}

          {/* Row: Email (Read Only) */}
          {userEmail && (
            <div className="p-4 sm:px-6 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="sm:w-36 shrink-0 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                {isRTL ? "البريد الإلكتروني" : "Email address"}
              </div>
              <div className="flex-1 min-w-0 text-sm text-zinc-600 dark:text-zinc-400 truncate">
                {userEmail}
              </div>
            </div>
          )}

          {/* Row: Advanced Settings Link */}
          <div className="p-4 sm:px-6 sm:py-4 flex items-center justify-between gap-3 bg-zinc-50/50 dark:bg-zinc-950/40">
            <div className="flex flex-col">
              <span className="text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100">
                {isRTL ? "مركز حسابات My Nitx" : "My Nitx Account Portal"}
              </span>
              <span className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">
                {isRTL ? "إدارة الفواتير والاشتراكات المتقدمة" : "Manage billing, invoices, and organization spaces"}
              </span>
            </div>

            <a
              href={myNitxDashboardUrl}
              onClick={handleManageAccountClick}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:text-black dark:hover:text-white px-3 py-1.5 rounded-[10px] corner-squircle border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 transition-colors shrink-0"
            >
              <span>{isRTL ? "فتح المركز" : "Open Portal"}</span>
              <ExternalLink className="size-3.5" />
            </a>
          </div>
        </div>

        {/* Danger Zone: Delete My Account */}
        {shouldShowDeleteAccount && (
          <div className="bg-white dark:bg-zinc-900 border border-red-200/80 dark:border-red-900/50 rounded-[16px] sm:rounded-[20px] corner-squircle p-4 sm:px-6 sm:py-5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-col min-w-0">
              <h4 className="text-sm font-semibold text-red-700 dark:text-red-400">
                {isRTL ? "حذف الحساب" : "Delete Account"}
              </h4>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                {isRTL
                  ? "حذف حسابك في Nitx وجميع البيانات المرتبطة به نهائيا."
                  : "Permanently remove your Nitx account and associated data."}
              </p>
            </div>
            <button
              type="button"
              onClick={openDeleteFlow}
              className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-[10px] corner-squircle border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 text-xs sm:text-sm font-medium text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/70 transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
            >
              <Trash2 className="size-4 shrink-0" />
              <span>{isRTL ? "حذف حسابي" : "Delete My Account"}</span>
            </button>
          </div>
        )}
      </div>
    );
  };

  // Render detail contents for General Preferences
  const renderPreferencesDetail = () => {
    const statusView = renderSectionStatus("preferences", true);
    if (statusView) return statusView;

    return (
      <div className="flex flex-col gap-5">
      {sectionErrors.preferences &&
        renderErrorBanner(
          sectionErrors.preferences,
          failedPreference ? retryFailedPreference : undefined
        )}
      <div className="w-full bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800/90 rounded-[16px] sm:rounded-[20px] corner-squircle divide-y divide-zinc-200/80 dark:divide-zinc-800/80 shadow-[0_1px_2px_rgba(0,0,0,0.02)] overflow-hidden">
        <div className="p-4 sm:px-6 sm:py-4">
          <h3 className="text-[15px] sm:text-[16px] font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight">
            {isRTL ? "التفضيلات العامة" : "General Preferences"}
          </h3>
          <p className="text-xs sm:text-[13px] text-zinc-500 dark:text-zinc-400 mt-0.5">
            {isRTL
              ? `كيف يبدو ويتحدث إليك ${platformDisplayName}`
              : `How ${platformDisplayName} looks and speaks to you`}
          </p>
        </div>

        {/* Row 1: Language */}
        <div className="p-4 sm:px-6 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:w-36 md:w-44 shrink-0">
            <Globe className="size-[18px] text-zinc-700 dark:text-zinc-300 shrink-0 stroke-[1.75]" />
            <span className="text-[13px] sm:text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {isRTL ? "اللغة" : "Language"}
            </span>
          </div>

          <div className="text-xs sm:text-[13px] text-zinc-500 dark:text-zinc-400 flex-1 sm:px-2">
            {isRTL ? "اختر لغة الواجهة" : "Choose your interface language"}
          </div>

          <div className="sm:self-center shrink-0 w-full sm:w-auto">
            <Select value={language} onValueChange={handleLanguageChange}>
              <SelectTrigger className="h-9 sm:h-10 min-w-[120px] sm:min-w-[145px] w-full sm:w-auto rounded-[12px] corner-squircle border border-zinc-200 dark:border-zinc-700/80 bg-white dark:bg-zinc-900 px-3 py-2 text-xs sm:text-sm font-normal text-zinc-800 dark:text-zinc-200 shadow-none hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors focus:ring-1 focus:ring-zinc-400">
                <SelectValue placeholder="Language" />
              </SelectTrigger>
              <SelectContent className="rounded-[16px] corner-squircle border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-lg">
                <SelectItem value="en" className="text-xs sm:text-sm py-2">
                  English
                </SelectItem>
                <SelectItem value="ar" className="text-xs sm:text-sm py-2">
                  العربية
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Row 2: Theme */}
        <div className="p-4 sm:px-6 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:w-36 md:w-44 shrink-0">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-zinc-800 dark:text-zinc-200 shrink-0">
              <g clipPath="url(#clip0_theme_icon)">
                <path d="M9 16.5C13.1421 16.5 16.5 13.1421 16.5 9C16.5 4.85786 13.1421 1.5 9 1.5C4.85786 1.5 1.5 4.85786 1.5 9C1.5 13.1421 4.85786 16.5 9 16.5Z" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M9 16.5V1.5" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M9 5.25H15.375" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
                <path d="M9 12.75H15.375" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
                <path d="M9 9H16.5" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
              </g>
              <defs>
                <clipPath id="clip0_theme_icon">
                  <rect width="18" height="18" fill="white" />
                </clipPath>
              </defs>
            </svg>

            <span className="text-[13px] sm:text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {isRTL ? "المظهر" : "Theme"}
            </span>
          </div>

          <div className="text-xs sm:text-[13px] text-zinc-500 dark:text-zinc-400 flex-1 sm:px-2">
            {isRTL ? "اختر مظهر الواجهة" : "Choose your interface appearance"}
          </div>

          <div className="sm:self-center shrink-0">
            <div className="inline-flex items-center p-1 rounded-[14px] sm:rounded-[16px] corner-squircle border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50/50 dark:bg-zinc-850 gap-1">
              <button
                type="button"
                onClick={() => handleThemeChange("light")}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] sm:rounded-[12px] corner-squircle text-xs font-medium transition-all cursor-pointer",
                  !isDarkActive
                    ? "bg-[#18181b] text-white shadow-sm"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 bg-transparent"
                )}
              >
                <Sun className="size-3.5 stroke-[2]" />
                <span>{isRTL ? "فاتح" : "Light"}</span>
              </button>

              <button
                type="button"
                onClick={() => handleThemeChange("dark")}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] sm:rounded-[12px] corner-squircle text-xs font-medium transition-all cursor-pointer",
                  isDarkActive
                    ? "bg-[#18181b] dark:bg-white text-white dark:text-zinc-900 shadow-sm"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 bg-transparent"
                )}
              >
                <Moon className="size-3.5 stroke-[2]" />
                <span>{isRTL ? "داكن" : "Dark"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
      </div>
    );
  };

  // Render detail contents for Current Plan
  const renderPlanDetail = () => {
    const statusView = renderSectionStatus("plan", hasPlanData);
    if (statusView) return statusView;
    if (!hasPlanData) {
      return renderEmptyState(
        isRTL ? "لا توجد تفاصيل خطة نشطة متاحة" : "No active plan details available."
      );
    }

    const loadError = sectionStatus?.plan?.error;

    return (
      <div className="flex flex-col gap-5">
      {loadError && renderErrorBanner(loadError, sectionStatus?.plan?.onRetry)}
      <div className="w-full bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800/90 rounded-[16px] sm:rounded-[20px] corner-squircle divide-y divide-zinc-200/80 dark:divide-zinc-800/80 shadow-[0_1px_2px_rgba(0,0,0,0.02)] overflow-hidden">
        <div className="p-4 sm:px-6 sm:py-4">
          <h3 className="text-[15px] sm:text-[16px] font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight">
            {isRTL ? "الخطة الحالية" : "Current Plan"}
          </h3>
          <p className="text-xs sm:text-[13px] text-zinc-500 dark:text-zinc-400 mt-0.5">
            {isRTL ? `اشتراكك في ${platformDisplayName}` : `Your ${platformDisplayName} subscription`}
          </p>
        </div>

        {/* Row 1: Plan Name */}
        <div className="p-4 sm:px-6 sm:py-4 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:w-36 md:w-44 shrink-0">
            <Sparkles className="size-4 text-zinc-700 dark:text-zinc-300 shrink-0" />
            <span className="text-[13px] sm:text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {isRTL ? "الخطة" : "Plan"}
            </span>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap flex-1">
            <span className="text-sm font-normal text-zinc-800 dark:text-zinc-200">
              {planName || "-"}
            </span>
            {planBadge && (
              <span className="bg-[#EEF2FF] dark:bg-blue-950/60 text-[#305DFD] dark:text-blue-400 text-xs font-semibold px-2.5 py-0.5 rounded-[8px] corner-squircle inline-flex items-center leading-none">
                {planBadge}
              </span>
            )}
          </div>
        </div>

        {/* Row 2: Next payment */}
        {nextPaymentDate && (
          <div className="p-4 sm:px-6 sm:py-4 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <div className="flex items-center gap-2.5 sm:w-36 md:w-44 shrink-0">
              <CreditCard className="size-4 text-zinc-700 dark:text-zinc-300 shrink-0" />
              <span className="text-[13px] sm:text-sm font-medium text-zinc-900 dark:text-zinc-100">
                {isRTL ? "الدفع التالي" : "Next payment"}
              </span>
            </div>

            <div className="text-sm font-normal text-zinc-800 dark:text-zinc-200 flex-1">
              {nextPaymentDate}
            </div>
          </div>
        )}

        {/* Row 3: Credits Usage */}
        {(usedCredits !== undefined || availableCredits !== undefined) && (
          <div className="p-4 sm:px-6 sm:py-4 flex flex-col md:flex-row md:items-center gap-3 md:gap-4">
            <div className="flex items-center gap-2.5 md:w-44 shrink-0">
              <Sliders className="size-4 text-zinc-700 dark:text-zinc-300 shrink-0" />
              <span className="text-[13px] sm:text-sm font-medium text-zinc-900 dark:text-zinc-100">
                {isRTL ? "الرصيد" : "Credits"}
              </span>
            </div>

            <div className="flex-1 flex flex-col gap-1.5 w-full">
              <div className="flex items-center justify-between gap-3 text-xs sm:text-sm font-medium">
                {usedCredits !== undefined && (
                  <span className="text-zinc-700 dark:text-zinc-300">
                    {isRTL ? `المستخدم: ${usedCredits.toLocaleString()}` : `Used: ${usedCredits.toLocaleString()}`}
                  </span>
                )}
                {availableCredits !== undefined && (
                  <span className="text-zinc-500 dark:text-zinc-400 ms-auto">
                    {isRTL ? `المتاح: ${availableCredits.toLocaleString()}` : `Available: ${availableCredits.toLocaleString()}`}
                  </span>
                )}
              </div>

              {usagePercentage !== null && (
                <div
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={usagePercentage}
                  aria-label={isRTL ? "استخدام الرصيد" : "Credit usage"}
                  className="w-full h-1.5 sm:h-2 bg-[#E5E7EB] dark:bg-zinc-800 rounded-full overflow-hidden"
                >
                  <div
                    className="h-full bg-[#183EC2] dark:bg-[#305DFD] rounded-full transition-all duration-500"
                    style={{ width: `${usagePercentage}%` }}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      </div>
    );
  };

  // Render detail contents for Connect to MCP
  const renderMcpDetail = () => {
    const mcpTabs: Array<{ key: McpAppTabKey; label: string }> = [
      { key: "claude", label: "Claude" },
      { key: "chatgpt", label: "ChatGPT" },
      { key: "claude-code", label: "Claude Code" },
      { key: "cursor", label: "Cursor" },
      { key: "codex", label: "Codex" },
    ];

    const resolvedStarterPrompt =
      mcpStarterPrompt ||
      `Use ${platformDisplayName} to create a new project and summarize my recent assets.`;

    const claudeCodeCommand = `claude mcp add --transport http ${mcpServerName} ${mcpUrl}`;
    const cursorConfigJson = JSON.stringify(
      {
        mcpServers: {
          [mcpServerName]: {
            type: "http",
            url: mcpUrl,
          },
        },
      },
      null,
      2
    );
    const codexCommands = `codex mcp add ${mcpServerName} --url ${mcpUrl}\ncodex mcp login ${mcpServerName}`;

    const handleCopyMcp = async (key: string, value: string, successLabel?: string) => {
      try {
        if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(value);
        }
        setCopiedMcpKey(key);
        toast.success(
          successLabel || (isRTL ? "تم النسخ إلى الحافظة" : "Copied to clipboard")
        );
        setTimeout(() => {
          setCopiedMcpKey((prev) => (prev === key ? null : prev));
        }, 2000);
      } catch {
        toast.error(isRTL ? "تعذر النسخ إلى الحافظة" : "Could not copy to clipboard");
      }
    };

    const handleMcpTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
      const last = mcpTabs.length - 1;
      let nextIndex: number | null = null;
      if (e.key === "ArrowRight") {
        nextIndex = isRTL ? (index === 0 ? last : index - 1) : (index === last ? 0 : index + 1);
      } else if (e.key === "ArrowLeft") {
        nextIndex = isRTL ? (index === last ? 0 : index + 1) : (index === 0 ? last : index - 1);
      } else if (e.key === "Home") {
        nextIndex = 0;
      } else if (e.key === "End") {
        nextIndex = last;
      }
      if (nextIndex !== null) {
        e.preventDefault();
        const nextTab = mcpTabs[nextIndex];
        setActiveMcpTab(nextTab.key);
        const btn = document.getElementById(`${mcpTabId}-tab-${nextTab.key}`);
        btn?.focus();
      }
    };

    const handleDisconnectApp = async (appId: string) => {
      if (disconnectingAppId) return;
      if (!onDisconnectMcpApp) {
        setMcpError(
          isRTL
            ? "فصل التطبيق غير متاح حاليا."
            : "Disconnecting this app is not available right now."
        );
        return;
      }
      setDisconnectingAppId(appId);
      setMcpError(null);
      try {
        await onDisconnectMcpApp(appId);
        toast.success(isRTL ? "تم فصل التطبيق بنجاح" : "App disconnected");
      } catch (err) {
        const msg =
          err instanceof Error && err.message
            ? err.message
            : isRTL
            ? "تعذر فصل التطبيق. يرجى المحاولة مرة أخرى."
            : "Could not disconnect app. Please try again.";
        setMcpError(msg);
        toast.error(msg);
      } finally {
        setDisconnectingAppId(null);
      }
    };

    const renderStepBadge = (num: number) => (
      <span className="size-[22px] rounded-full bg-[#212121] dark:bg-zinc-100 text-white dark:text-zinc-900 text-[11.5px] font-medium flex items-center justify-center shrink-0 mt-0.5">
        {num}
      </span>
    );

    const renderCopyBox = (copyKey: string, text: string, multiline = false) => {
      const isCopied = copiedMcpKey === copyKey;
      return (
        <div
          dir="ltr"
          className="w-full rounded-[10px] corner-squircle bg-[#fafafa] dark:bg-zinc-950 border border-[#d9dae4] dark:border-zinc-800 px-3.5 py-3 flex items-start justify-between gap-3"
        >
          {multiline ? (
            <pre className="flex-1 min-w-0 font-mono text-[12px] sm:text-[12.5px] text-zinc-900 dark:text-zinc-100 whitespace-pre-wrap break-all leading-relaxed m-0">
              {text}
            </pre>
          ) : (
            <code className="flex-1 min-w-0 font-mono text-[12.5px] sm:text-[13px] text-zinc-900 dark:text-zinc-100 break-all leading-normal">
              {text}
            </code>
          )}
          <button
            type="button"
            onClick={() => handleCopyMcp(copyKey, text)}
            aria-label={isRTL ? "نسخ" : "Copy"}
            className="shrink-0 p-1 rounded-[6px] text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            {isCopied ? (
              <Check className="size-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Copy className="size-4" />
            )}
          </button>
        </div>
      );
    };

    const renderStarterPromptButton = (variant: "dark" | "green") => {
      const isCopied = copiedMcpKey === `prompt-${activeMcpTab}`;
      return (
        <button
          type="button"
          onClick={() =>
            handleCopyMcp(
              `prompt-${activeMcpTab}`,
              resolvedStarterPrompt,
              isRTL ? "تم نسخ موجه البداية" : "Starter prompt copied"
            )
          }
          className={cn(
            "w-full min-h-[40px] px-4 py-2.5 rounded-[10px] corner-squircle text-[13.5px] font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600",
            variant === "green"
              ? "bg-[#71d083] hover:bg-[#5ec271] text-[#212121]"
              : "bg-[#212121] hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900"
          )}
        >
          {isCopied ? <Check className="size-4 shrink-0" /> : <Copy className="size-4 shrink-0" />}
          <span>
            {isCopied
              ? isRTL
                ? "تم النسخ"
                : "Copied"
              : isRTL
              ? "نسخ موجه البداية"
              : "Copy starter prompt"}
          </span>
        </button>
      );
    };

    return (
      <div className="flex flex-col gap-4">
        {mcpError && renderErrorBanner(mcpError)}

        {/* Main Card: Connect to MCP */}
        <div className="w-full bg-white dark:bg-zinc-900 border border-[#d9dae4] dark:border-zinc-800/90 rounded-[14px] sm:rounded-[16px] corner-squircle shadow-[0_1px_2px_rgba(0,0,0,0.02)] overflow-hidden">
          <div className="px-5 sm:px-6 pt-5 pb-4">
            <h3 className="text-[15.5px] font-semibold text-[#212121] dark:text-zinc-100">
              {isRTL ? "الاتصال بـ MCP" : "Connect to MCP"}
            </h3>
            <p className="text-[12.5px] text-zinc-600 dark:text-zinc-400 mt-1">
              {isRTL
                ? `استخدم ${platformDisplayName} من تطبيق الذكاء الاصطناعي الخاص بك`
                : `Use ${platformDisplayName} from your AI app`}
            </p>
          </div>

          <div className="h-px w-full bg-[#d9dae4] dark:bg-zinc-800" />

          {/* App Tablist */}
          <div
            role="tablist"
            aria-label={isRTL ? "اختر تطبيق الذكاء الاصطناعي" : "Choose your AI app"}
            className="px-4 py-3 flex items-center gap-1 flex-wrap"
          >
            {mcpTabs.map((tab, idx) => {
              const isSelected = activeMcpTab === tab.key;
              return (
                <button
                  key={tab.key}
                  id={`${mcpTabId}-tab-${tab.key}`}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  aria-controls={`${mcpTabId}-panel`}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setActiveMcpTab(tab.key)}
                  onKeyDown={(e) => handleMcpTabKeyDown(e, idx)}
                  className={cn(
                    "px-3 py-1.5 rounded-[8px] corner-squircle text-[13.5px] font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600",
                    isSelected
                      ? "bg-[#212121] dark:bg-white text-white dark:text-zinc-900"
                      : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800/60"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="h-px w-full bg-[#d9dae4] dark:bg-zinc-800" />

          {/* Tabpanel */}
          <div
            id={`${mcpTabId}-panel`}
            role="tabpanel"
            aria-labelledby={`${mcpTabId}-tab-${activeMcpTab}`}
            className="p-5 sm:p-6 flex flex-col gap-6"
          >
            {activeMcpTab === "claude" && (
              <>
                <div className="flex items-start gap-3">
                  {renderStepBadge(1)}
                  <div className="flex-1 min-w-0 flex flex-col gap-2">
                    <h4 className="text-[15px] sm:text-[15.5px] font-semibold text-zinc-900 dark:text-zinc-100">
                      {isRTL
                        ? `انسخ رابط موصل ${platformDisplayName}`
                        : `Copy the ${platformDisplayName} connector URL`}
                    </h4>
                    <p className="text-[12.5px] text-zinc-600 dark:text-zinc-400">
                      {isRTL
                        ? "ستلصق هذا الرابط في Claude في الخطوة التالية."
                        : "You'll paste this URL into Claude in the next step."}
                    </p>
                    {renderCopyBox("claude-url", mcpUrl)}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  {renderStepBadge(2)}
                  <div className="flex-1 min-w-0 flex flex-col gap-2">
                    <h4 className="text-[15px] sm:text-[15.5px] font-semibold text-zinc-900 dark:text-zinc-100">
                      {isRTL
                        ? `أضف ${platformDisplayName} كموصل مخصص`
                        : `Add ${platformDisplayName} as a custom connector`}
                    </h4>
                    <p className="text-[12.5px] text-zinc-600 dark:text-zinc-400">
                      {isRTL
                        ? `في تطبيق Claude أو claude.ai، افتح Customize ثم Connectors ثم + Add ثم Add custom connector. سمه ${platformDisplayName} والصق الرابط واضغط Add.`
                        : `In the Claude desktop app or claude.ai, open Customize -> Connectors, then + Add -> Add custom connector. Name it ${platformDisplayName}, paste the URL and click Add.`}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        handleCopyMcp(
                          "claude-connector",
                          mcpUrl,
                          isRTL
                            ? "تم نسخ الرابط. الصقه في إعدادات موصل Claude."
                            : "Connector URL copied. Paste it in Claude's connector settings."
                        );
                      }}
                      className="w-full min-h-[40px] px-4 py-2.5 rounded-[10px] corner-squircle bg-white dark:bg-zinc-900 border border-[#d9dae4] dark:border-zinc-700 text-[13.5px] font-medium text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                    >
                      {isRTL ? "إضافة موصل مخصص" : "Add custom connector"}
                    </button>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  {renderStepBadge(3)}
                  <div className="flex-1 min-w-0 flex flex-col gap-2">
                    <h4 className="text-[15px] sm:text-[15.5px] font-semibold text-zinc-900 dark:text-zinc-100">
                      {isRTL ? "سجل الدخول وابدأ الإنشاء" : "Sign in and start creating"}
                    </h4>
                    <p className="text-[12.5px] text-zinc-600 dark:text-zinc-400">
                      {isRTL
                        ? `اضغط Connect على ${platformDisplayName} وسجل الدخول، ثم افتح Claude مع جاهزية الموجه.`
                        : `Click Connect on ${platformDisplayName} and sign in, then open Claude with the prompt ready.`}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        if (onMcpStartCreating) {
                          onMcpStartCreating("claude");
                        } else if (typeof window !== "undefined") {
                          window.open(
                            `https://claude.ai/new?q=${encodeURIComponent(resolvedStarterPrompt)}`,
                            "_blank",
                            "noopener,noreferrer"
                          );
                        }
                      }}
                      className="w-full sm:w-auto sm:min-w-[260px] max-w-[462px] min-h-[40px] px-5 py-2.5 rounded-[12px] corner-squircle bg-[#eb8f70] hover:bg-[#e07d5c] text-white text-[14px] font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#eb8f70] focus-visible:ring-offset-2"
                    >
                      <Sparkles className="size-4 shrink-0" />
                      <span>{isRTL ? "ابدأ الإنشاء" : "Start creating"}</span>
                    </button>
                    <p className="text-[12px] text-zinc-500 dark:text-zinc-400">
                      {isRTL
                        ? "يتطلب إكمال الخطوتين 1 و 2 أولا."
                        : "Requires steps 1 and 2 completed first."}
                    </p>
                  </div>
                </div>
              </>
            )}

            {activeMcpTab === "chatgpt" && (
              <>
                <div className="flex items-start gap-3">
                  {renderStepBadge(1)}
                  <div className="flex-1 min-w-0 flex flex-col gap-2">
                    <h4 className="text-[15px] sm:text-[15.5px] font-semibold text-zinc-900 dark:text-zinc-100">
                      {isRTL
                        ? `انسخ رابط موصل ${platformDisplayName}`
                        : `Copy the ${platformDisplayName} connector URL`}
                    </h4>
                    <p className="text-[12.5px] text-zinc-600 dark:text-zinc-400">
                      {isRTL
                        ? "ستلصق هذا الرابط في ChatGPT في الخطوة التالية."
                        : "You'll paste this URL into ChatGPT in the next step."}
                    </p>
                    {renderCopyBox("chatgpt-url", mcpUrl)}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  {renderStepBadge(2)}
                  <div className="flex-1 min-w-0 flex flex-col gap-2">
                    <h4 className="text-[15px] sm:text-[15.5px] font-semibold text-zinc-900 dark:text-zinc-100">
                      {isRTL ? "اربط حسابك في Nitx" : "Connect your Nitx account"}
                    </h4>
                    <p className="text-[12.5px] text-zinc-600 dark:text-zinc-400">
                      {isRTL
                        ? `اتبع الخطوات في ChatGPT لتسجيل الدخول إلى ${platformDisplayName} والاتصال.`
                        : `Follow the prompts in ChatGPT to sign in to ${platformDisplayName} and connect.`}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  {renderStepBadge(3)}
                  <div className="flex-1 min-w-0 flex flex-col gap-2">
                    <h4 className="text-[15px] sm:text-[15.5px] font-semibold text-zinc-900 dark:text-zinc-100">
                      {isRTL ? "ابدأ الإنشاء في ChatGPT" : "Start creating in ChatGPT"}
                    </h4>
                    <p className="text-[12.5px] text-zinc-600 dark:text-zinc-400">
                      {isRTL
                        ? `بعد الاتصال، اطلب من ChatGPT الإنشاء باستخدام ${platformDisplayName}. جرب هذا الموجه مع صورة منتج.`
                        : `Once connected, ask ChatGPT to create with ${platformDisplayName}. Try this prompt with a product image.`}
                    </p>
                    {renderStarterPromptButton("dark")}
                  </div>
                </div>
              </>
            )}

            {activeMcpTab === "claude-code" && (
              <>
                <div className="flex items-start gap-3">
                  {renderStepBadge(1)}
                  <div className="flex-1 min-w-0 flex flex-col gap-2">
                    <h4 className="text-[15px] sm:text-[15.5px] font-semibold text-zinc-900 dark:text-zinc-100">
                      {isRTL ? `أضف ${platformDisplayName}` : `Add ${platformDisplayName}`}
                    </h4>
                    <p className="text-[12.5px] text-zinc-600 dark:text-zinc-400">
                      {isRTL
                        ? `شغل هذا الأمر في الطرفية لإضافة خادم MCP الخاص بـ ${platformDisplayName}.`
                        : `Run this command in your terminal to add the ${platformDisplayName} MCP server.`}
                    </p>
                    {renderCopyBox("claude-code-cmd", claudeCodeCommand, true)}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  {renderStepBadge(2)}
                  <div className="flex-1 min-w-0 flex flex-col gap-2">
                    <h4 className="text-[15px] sm:text-[15.5px] font-semibold text-zinc-900 dark:text-zinc-100">
                      {isRTL ? "اتصل وابدأ الإنشاء" : "Connect and start creating"}
                    </h4>
                    <p className="text-[12.5px] text-zinc-600 dark:text-zinc-400">
                      {isRTL
                        ? `شغل /mcp في Claude Code وسجل الدخول، ثم اطلب من Claude Code الإنشاء باستخدام ${platformDisplayName}.`
                        : `Run /mcp in Claude Code and sign in, then ask Claude Code to create with ${platformDisplayName}.`}
                    </p>
                  </div>
                </div>
              </>
            )}

            {activeMcpTab === "cursor" && (
              <>
                <div className="flex items-start gap-3">
                  {renderStepBadge(1)}
                  <div className="flex-1 min-w-0 flex flex-col gap-2">
                    <h4 className="text-[15px] sm:text-[15.5px] font-semibold text-zinc-900 dark:text-zinc-100">
                      {isRTL
                        ? `أضف ${platformDisplayName} إلى إعدادات MCP`
                        : `Add ${platformDisplayName} to your MCP config`}
                    </h4>
                    <p className="text-[12.5px] text-zinc-600 dark:text-zinc-400">
                      {isRTL
                        ? "أضف هذا الإعداد في ~/.cursor/mcp.json أو ملف .cursor/mcp.json داخل المشروع."
                        : "Drop this into ~/.cursor/mcp.json, or the project's .cursor/mcp.json."}
                    </p>
                    {renderCopyBox("cursor-json", cursorConfigJson, true)}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  {renderStepBadge(2)}
                  <div className="flex-1 min-w-0 flex flex-col gap-2">
                    <h4 className="text-[15px] sm:text-[15.5px] font-semibold text-zinc-900 dark:text-zinc-100">
                      {isRTL ? "ابدأ الإنشاء في Cursor" : "Start creating in Cursor"}
                    </h4>
                    <p className="text-[12.5px] text-zinc-600 dark:text-zinc-400">
                      {isRTL
                        ? `يسجل Cursor الدخول عبر المتصفح في المرة الأولى التي يستدعي فيها أداة ${platformDisplayName}.`
                        : `Cursor signs in through the browser the first time it calls a ${platformDisplayName} tool.`}
                    </p>
                    {renderStarterPromptButton("green")}
                    <p className="text-[12px] text-zinc-500 dark:text-zinc-400">
                      {isRTL ? "الصقه في محادثة Cursor." : "Paste into Cursor's chat."}
                    </p>
                  </div>
                </div>
              </>
            )}

            {activeMcpTab === "codex" && (
              <>
                <div className="flex items-start gap-3">
                  {renderStepBadge(1)}
                  <div className="flex-1 min-w-0 flex flex-col gap-2">
                    <h4 className="text-[15px] sm:text-[15.5px] font-semibold text-zinc-900 dark:text-zinc-100">
                      {isRTL ? `أضف خادم ${platformDisplayName}` : `Add the ${platformDisplayName} server`}
                    </h4>
                    <p className="text-[12.5px] text-zinc-600 dark:text-zinc-400">
                      {isRTL
                        ? "أمران: أضف الخادم، ثم سجل الدخول عبر المتصفح."
                        : "Two commands: add the server, then sign in through the browser."}
                    </p>
                    {renderCopyBox("codex-cmds", codexCommands, true)}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  {renderStepBadge(2)}
                  <div className="flex-1 min-w-0 flex flex-col gap-2">
                    <h4 className="text-[15px] sm:text-[15.5px] font-semibold text-zinc-900 dark:text-zinc-100">
                      {isRTL ? "ابدأ الإنشاء في Codex" : "Start creating in Codex"}
                    </h4>
                    <p className="text-[12.5px] text-zinc-600 dark:text-zinc-400">
                      {isRTL
                        ? `وجه Codex إلى ${platformDisplayName} ثم اطلب المهمة.`
                        : `Point Codex at ${platformDisplayName}, then at the job.`}
                    </p>
                    {renderStarterPromptButton("dark")}
                    <p className="text-[12px] text-zinc-500 dark:text-zinc-400">
                      {isRTL ? "الصقه في محادثة Codex." : "Paste into Codex's chat."}
                    </p>
                  </div>
                </div>
              </>
            )}

            <div>
              <a
                href={mcpDocsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[12.5px] text-zinc-900 dark:text-zinc-200 underline underline-offset-4 hover:opacity-80 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-[4px]"
              >
                {isRTL
                  ? "دليل الإعداد الكامل في وثائق Nitx"
                  : "Full setup guide in the Nitx docs"}
              </a>
            </div>
          </div>
        </div>

        {/* Secondary Card: Connected apps */}
        <div className="w-full bg-white dark:bg-zinc-900 border border-[#e6e7ec] dark:border-zinc-800/90 rounded-[14px] sm:rounded-[16px] corner-squircle px-5 py-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h4 className="text-[15px] sm:text-[16px] font-medium text-zinc-900 dark:text-zinc-100">
              {isRTL ? "التطبيقات المتصلة" : "Connected apps"}
            </h4>
            <p className="text-[12px] sm:text-[13px] text-zinc-500 dark:text-zinc-400">
              {connectedMcpApps.length === 0
                ? isRTL
                  ? "لا توجد تطبيقات ذكاء اصطناعي متصلة بعد. اتبع الخطوات أعلاه لربط تطبيق."
                  : "No AI apps connected yet. Follow the steps above to connect one."
                : isRTL
                ? "التطبيقات التي يمكنها الوصول إلى Nitx نيابة عنك"
                : "Apps that can access Nitx on your behalf"}
            </p>
          </div>

          {connectedMcpApps.length > 0 && (
            <div className="flex flex-col divide-y divide-zinc-200/80 dark:divide-zinc-800/80">
              {connectedMcpApps.map((app) => {
                const isConnected = app.status !== "disconnected";
                const isDisconnecting = disconnectingAppId === app.id;
                const metaParts = [app.scope, app.lastUsed].filter(Boolean);
                return (
                  <div
                    key={app.id}
                    className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="size-9 rounded-full bg-[#d97757] text-white flex items-center justify-center shrink-0">
                        <Sparkles className="size-4" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                            {app.name}
                          </span>
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full text-[10px] font-medium leading-none",
                              isConnected
                                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                            )}
                          >
                            {isConnected
                              ? isRTL
                                ? "متصل"
                                : "Connected"
                              : isRTL
                              ? "غير متصل"
                              : "Disconnected"}
                          </span>
                        </div>
                        {metaParts.length > 0 && (
                          <span className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                            {metaParts.join(" · ")}
                          </span>
                        )}
                      </div>
                    </div>

                    {isConnected && (
                      <button
                        type="button"
                        onClick={() => handleDisconnectApp(app.id)}
                        disabled={isDisconnecting}
                        className="min-h-[34px] px-3.5 py-1.5 rounded-[9px] corner-squircle border border-[#d9dae4] dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors disabled:opacity-50 shrink-0 self-start sm:self-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                      >
                        {isDisconnecting
                          ? isRTL
                            ? "جاري الفصل..."
                            : "Disconnecting..."
                          : isRTL
                          ? "فصل"
                          : "Disconnect"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  };

  // Render confirmation flow for Delete My Account
  const renderDeleteAccountDetail = () => {
    const scrollFieldIntoView = (e: React.FocusEvent<HTMLInputElement>) => {
      e.currentTarget.scrollIntoView({ block: "nearest", behavior: "smooth" });
    };

    if (isAccountDeleted) {
      return (
        <div
          role="status"
          data-testid="delete-account-done"
          className="w-full bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800/90 rounded-[16px] sm:rounded-[20px] corner-squircle p-6 flex flex-col items-center gap-3 text-center"
        >
          <CheckCircle2 className="size-10 text-emerald-600 dark:text-emerald-400" aria-hidden />
          <h3 className="text-[15px] sm:text-base font-semibold text-zinc-900 dark:text-zinc-100">
            {isRTL ? "تم حذف حسابك" : "Your account has been deleted"}
          </h3>
          <p className="inline-flex items-center gap-2 text-xs sm:text-[13px] text-zinc-600 dark:text-zinc-400">
            <Loader2 className="size-4 animate-spin shrink-0" aria-hidden />
            <span>{isRTL ? "جارٍ تسجيل خروجك" : "Signing you out"}</span>
          </p>
        </div>
      );
    }

    return (
      <form
        className="flex flex-col gap-4"
        data-testid="delete-account-form"
        onSubmit={(e) => {
          e.preventDefault();
          handleConfirmDeleteAccount();
        }}
      >
        {deleteAccountError &&
          renderErrorBanner(
            deleteAccountError,
            onDeleteAccount && canConfirmDelete
              ? handleConfirmDeleteAccount
              : undefined
          )}

        <div className="w-full bg-white dark:bg-zinc-900 border border-red-200/90 dark:border-red-900/60 rounded-[16px] sm:rounded-[20px] corner-squircle p-4 sm:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col gap-4">
          <div className="flex items-start gap-3">
            <div className="size-10 rounded-[12px] corner-squircle bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="size-5" />
            </div>
            <div className="flex flex-col min-w-0">
              <h3 className="text-[15px] sm:text-base font-semibold text-zinc-900 dark:text-zinc-100">
                {isRTL ? "تأكيد حذف الحساب" : "Confirm account deletion"}
              </h3>
              <p className="text-xs sm:text-[13px] text-zinc-600 dark:text-zinc-400 mt-1">
                {isRTL
                  ? "يرجى مراجعة ما سيحدث قبل المتابعة. لا يمكن التراجع عن هذا الإجراء."
                  : "Please review what will happen before continuing. This action cannot be undone."}
              </p>
            </div>
          </div>

          {(userName || userEmail) && (
            <div className="rounded-[12px] corner-squircle bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800/80 px-3.5 py-2.5 flex flex-col gap-0.5">
              {userName && (
                <span className="text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                  {userName}
                </span>
              )}
              {userEmail && (
                <span className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                  {userEmail}
                </span>
              )}
            </div>
          )}

          <ul className="flex flex-col gap-2 text-xs sm:text-[13px] text-zinc-700 dark:text-zinc-300 bg-red-50/60 dark:bg-red-950/25 border border-red-200/60 dark:border-red-900/40 rounded-[12px] corner-squircle p-3.5 list-disc ps-7">
            <li>
              {isRTL
                ? "يُحذف حسابك وملفك الشخصي، وتفقد الوصول إلى جميع منتجات Nitx."
                : "Your account and profile are deleted, and you lose access to every Nitx product."}
            </li>
            <li>
              {isRTL
                ? "تُحذف كل مساحة تملكها، لك ولأعضائها، مع شاشاتها ومحتواها وتصاميمها وجهات اتصالها وحملاتها."
                : "Every space you own is deleted for you and its members, with its screens, content, designs, contacts and campaigns."}
            </li>
            <li>
              {isRTL
                ? "تُزال تراخيصك واشتراكاتك وأرصدتك ورصيد محفظتك وفواتيرك ووسائل الدفع المحفوظة. لا تُسترد الأرصدة المتبقية ولا مدة الاشتراك."
                : "Your licenses, subscriptions, credits, wallet balance, invoices and saved payment methods are removed. Remaining balances and subscription time are not refunded."}
            </li>
            <li>
              {isRTL
                ? "يُسجَّل خروجك من جميع الأجهزة فور اكتمال الحذف."
                : "You are signed out of every device as soon as deletion completes."}
            </li>
          </ul>

          {needsDeleteCode && (
            <div className="flex flex-col gap-2 pt-1">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <label
                  htmlFor={`${deleteFieldId}-code`}
                  className="text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100"
                >
                  {isRTL ? "رمز التحقق عبر البريد" : "Email verification code"}
                </label>
                {canRequestDeleteCode && (
                  <button
                    type="button"
                    data-testid="delete-account-send-code"
                    onClick={handleRequestDeleteCode}
                    disabled={isSendingDeleteCode || isDeletingAccount}
                    className="text-xs font-medium text-[#183EC2] dark:text-blue-400 hover:underline disabled:opacity-50 cursor-pointer rounded-[6px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    {isSendingDeleteCode
                      ? isRTL
                        ? "جاري الإرسال..."
                        : "Sending..."
                      : deleteCodeSent
                      ? isRTL
                        ? "إعادة إرسال الرمز"
                        : "Resend code"
                      : isRTL
                      ? "إرسال رمز التحقق"
                      : "Send verification code"}
                  </button>
                )}
              </div>
              <input
                id={`${deleteFieldId}-code`}
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={12}
                data-testid="delete-account-code"
                value={deleteCodeInput}
                onChange={(e) => setDeleteCodeInput(e.target.value)}
                onFocus={scrollFieldIntoView}
                disabled={isDeletingAccount}
                placeholder={isRTL ? "أدخل رمز التحقق" : "Enter verification code"}
                className="min-h-[44px] px-3 text-base sm:text-sm rounded-[10px] corner-squircle border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
              />
            </div>
          )}

          <div className="flex flex-col gap-1.5 pt-1">
            <label
              htmlFor={`${deleteFieldId}-phrase`}
              className="text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100"
            >
              {isRTL
                ? 'اكتب "حذف" أو "DELETE" للتأكيد'
                : 'Type "DELETE" to confirm'}
            </label>
            <input
              id={`${deleteFieldId}-phrase`}
              type="text"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              onFocus={scrollFieldIntoView}
              disabled={isDeletingAccount}
              placeholder={isRTL ? "حذف" : "DELETE"}
              aria-describedby={`${deleteFieldId}-hint`}
              className="min-h-[44px] px-3 text-base sm:text-sm rounded-[10px] corner-squircle border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
            />
            <span
              id={`${deleteFieldId}-hint`}
              className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400"
            >
              {isRTL
                ? "لن يتم حذف الحساب إلا بعد كتابة كلمة التأكيد والضغط على زر الحذف."
                : "Your account will only be deleted after entering the confirmation word and submitting."}
            </span>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={resetDeleteFlow}
              disabled={isDeletingAccount}
              className="min-h-[44px] sm:min-h-[40px] px-4 rounded-[10px] corner-squircle border border-zinc-200 dark:border-zinc-800 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              {isRTL ? "إلغاء" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={!canConfirmDelete}
              aria-busy={isDeletingAccount}
              className="min-h-[44px] sm:min-h-[40px] px-4 rounded-[10px] corner-squircle bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2"
            >
              {isDeletingAccount ? (
                <>
                  <Loader2 className="size-4 animate-spin shrink-0" />
                  <span>{isRTL ? "جاري حذف الحساب..." : "Deleting account..."}</span>
                </>
              ) : (
                <>
                  <Trash2 className="size-4 shrink-0" />
                  <span>{isRTL ? "حذف حسابي" : "Delete My Account"}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    );
  };

  // Main Mobile Section List
  const renderMobileSectionList = () => {
    return (
      <div className="flex flex-col gap-3 w-full">
        {/* User Mini Profile Card at the top */}
        {hasUser && (
        <button
          type="button"
          onClick={() => setActiveSection("profile")}
          aria-label={isRTL ? `فتح الملف الشخصي: ${userName || userEmail}` : `Open profile: ${userName || userEmail}`}
          className="w-full bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800/90 rounded-[16px] corner-squircle p-4 flex items-center justify-between gap-3 active:scale-[0.99] transition-transform cursor-pointer text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Avatar className="size-12 !rounded-[12px] corner-squircle overflow-hidden shrink-0 border border-black/5 dark:border-white/10">
              {userImage && <AvatarImage src={userImage} alt={userName} className="!rounded-[12px]" />}
              <AvatarFallback className="!rounded-none bg-[#183EC2] text-white font-semibold text-sm flex items-center justify-center">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                {userName}
              </span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                {userEmail}
              </span>
            </div>
          </div>
          <ChevronRight className={cn("size-5 text-zinc-400 shrink-0", isRTL && "rotate-180")} />
        </button>
        )}

        {/* Section List Items */}
        <div className="w-full bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800/90 rounded-[16px] corner-squircle divide-y divide-zinc-200/80 dark:divide-zinc-800/80 shadow-[0_1px_2px_rgba(0,0,0,0.02)] overflow-hidden">
          {sections.map((section) => (
            <button
              key={section.key}
              type="button"
              onClick={() => setActiveSection(section.key)}
              className="w-full p-4 flex items-center justify-between gap-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 active:bg-zinc-100 dark:active:bg-zinc-800 transition-colors text-start cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-9 rounded-[10px] corner-squircle bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
                  {section.icon}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                    {isRTL ? section.titleAr : section.title}
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                    {isRTL ? section.descriptionAr : section.description}
                  </span>
                </div>
              </div>
              <ChevronRight className={cn("size-4 text-zinc-400 shrink-0", isRTL && "rotate-180")} />
            </button>
          ))}
        </div>

        {/* Destructive Account Action in Mobile Drawer */}
        {shouldShowDeleteAccount && (
          <div className="w-full bg-white dark:bg-zinc-900 border border-red-200/80 dark:border-red-900/50 rounded-[16px] corner-squircle shadow-[0_1px_2px_rgba(0,0,0,0.02)] overflow-hidden">
            <button
              type="button"
              onClick={openDeleteFlow}
              className="w-full p-4 flex items-center justify-between gap-3 hover:bg-red-50/70 dark:hover:bg-red-950/30 active:bg-red-100/70 dark:active:bg-red-950/50 transition-colors text-start cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-red-500"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-9 rounded-[10px] corner-squircle bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                  <Trash2 className="size-4 shrink-0" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-medium text-red-700 dark:text-red-400 truncate">
                    {isRTL ? "حذف حسابي" : "Delete My Account"}
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                    {isRTL
                      ? "حذف حسابك وبياناتك نهائيا"
                      : "Permanently delete your account and data"}
                  </span>
                </div>
              </div>
              <ChevronRight className={cn("size-4 text-red-400 shrink-0", isRTL && "rotate-180")} />
            </button>
          </div>
        )}
      </div>
    );
  };

  // Render detail contents for Space Settings: the selected space's image and
  // name, then the same members and invitations the space selector manages.
  const renderSpaceDetail = () => {
    const statusView = renderSectionStatus("space", hasSettingsSpace);
    if (statusView) return statusView;
    if (!hasSettingsSpace || !settingsSpace || !spaceSettings?.api) {
      return renderEmptyState(
        isRTL ? "لم يتم اختيار مساحة." : "No space is selected."
      );
    }

    return (
      <MembersAndNumbers
        // A different space starts clean: its own members, search and pages.
        key={settingsSpaceId}
        layout="embedded"
        spaceId={settingsSpaceId}
        spaceName={resolveSpaceSettingsName(settingsSpace, savedSpaceName)}
        spaceImage={getSpaceImageUrl(settingsSpace)}
        enableImageUpload={spaceSettings.enableImageUpload}
        api={spaceSettings.api}
        currentUserRole={resolveSpaceRole({
          role: settingsSpace.role,
          ownerId: settingsSpace.owner_id,
          userId: spaceSettings.currentUserId,
        })}
        ownerId={settingsSpace.owner_id}
        isOpen={open}
        onRefreshSpaces={spaceSettings.onRefreshSpaces}
        onSpaceNameChange={(nextName) => {
          setSavedSpaceName({
            spaceId: settingsSpaceId,
            nameAtSave: settingsSpace.name,
            name: nextName,
          });
          spaceSettings.onSpaceChange?.({ ...settingsSpace, name: nextName });
        }}
        onSpaceImageChange={(nextImage) => {
          spaceSettings.onSpaceChange?.(
            withSpaceImage(
              {
                ...settingsSpace,
                name: resolveSpaceSettingsName(settingsSpace, savedSpaceName),
              },
              nextImage,
            ),
          );
        }}
      />
    );
  };

  // Active detail view dispatcher
  const renderActiveDetailView = () => {
    if (isDeleteFlowOpen) {
      return renderDeleteAccountDetail();
    }
    switch (activeSection) {
      case "profile":
        return renderProfileDetail();
      case "preferences":
        return renderPreferencesDetail();
      case "space":
        return renderSpaceDetail();
      case "plan":
        return renderPlanDetail();
      case "mcp":
        return renderMcpDetail();
      default:
        return renderProfileDetail();
    }
  };

  return (
    <DrawerDialog
      open={open}
      onOpenChange={onOpenChange}
      onClose={() => onOpenChange(false)}
      title={modalTitle}
      dir={isRTL ? "rtl" : "ltr"}
      size="2xl"
      back={handleBack}
      backLabel={isRTL ? "رجوع" : "Back"}
      className="!rounded-[16px] sm:!rounded-[24px] corner-squircle bg-[#FAFAFA] dark:bg-zinc-950 overflow-hidden max-h-[88dvh]"
      headerClassName="px-5 sm:px-6 py-4 border-b border-zinc-200/80 dark:border-zinc-800/80"
      bodyClassName="p-4 sm:p-6 bg-[#FAFAFA] dark:bg-zinc-950 overflow-y-auto max-h-[calc(88dvh-5rem)] pb-[calc(env(safe-area-inset-bottom,0px)+1.5rem)]"
    >
      {isMobile ? (
        // Mobile View: Either the Section List, or the Selected Detail View with top back navigation
        <div className="flex flex-col w-full">
          {activeSection === null && !isDeleteFlowOpen ? (
            renderMobileSectionList()
          ) : (
            <div className="flex flex-col w-full">
              <button
                type="button"
                onClick={() => {
                  if (isDeleteFlowOpen) {
                    resetDeleteFlow();
                  } else {
                    setActiveSection(null);
                  }
                }}
                disabled={isDeletingAccount}
                className="flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white mb-3 cursor-pointer self-start disabled:opacity-50"
              >
                <ChevronLeft className={cn("size-4", isRTL && "rotate-180")} />
                <span>
                  {isDeleteFlowOpen && activeSection === "profile"
                    ? isRTL
                      ? "الرجوع إلى الملف والحساب"
                      : "Back to Profile & Account"
                    : isRTL
                    ? "الرجوع إلى قائمة الإعدادات"
                    : "Back to settings list"}
                </span>
              </button>
              {renderActiveDetailView()}
            </div>
          )}
        </div>
      ) : (
        // Desktop View: Two-pane section navigation (Tabs on left, Detail on right)
        // One height for every section, capped to the viewport: the navigation
        // stays put and only the active panel scrolls.
        <div
          className="flex gap-6 w-full items-start h-[min(var(--settings-panel-height),calc(88dvh-8rem))]"
          style={{ "--settings-panel-height": `${SETTINGS_PANEL_HEIGHT_PX}px` } as React.CSSProperties}
        >
          {/* Left Navigation Sidebar */}
          <div className="w-56 shrink-0 max-h-full overflow-y-auto flex flex-col gap-1.5 bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800/90 rounded-[18px] corner-squircle p-2 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
            {sections.map((section) => {
              const isActive = (activeSection || "profile") === section.key;
              return (
                <button
                  key={section.key}
                  type="button"
                  onClick={() => {
                    resetDeleteFlow();
                    setActiveSection(section.key);
                  }}
                  className={cn(
                    "flex items-center gap-3 w-full px-3 py-2.5 rounded-[12px] corner-squircle text-xs sm:text-sm font-medium transition-all text-start cursor-pointer",
                    isActive
                      ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-semibold"
                      : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 hover:text-zinc-900 dark:hover:text-zinc-100"
                  )}
                >
                  <div className={cn(
                    "size-7 rounded-[8px] corner-squircle flex items-center justify-center shrink-0",
                    isActive ? "bg-white dark:bg-zinc-700 shadow-xs" : "bg-zinc-100 dark:bg-zinc-800"
                  )}>
                    {section.icon}
                  </div>
                  <span className="truncate">{isRTL ? section.titleAr : section.title}</span>
                </button>
              );
            })}
          </div>

          {/* Right Detail Panel */}
          <div
            // A new section starts at the top.
            key={isDeleteFlowOpen ? "delete-account" : activeSection || "profile"}
            data-settings-panel=""
            className="flex-1 min-w-0 h-full overflow-y-auto overscroll-contain"
          >
            {renderActiveDetailView()}
          </div>
        </div>
      )}
    </DrawerDialog>
  );
}

export default AccountPreferencesModal;
