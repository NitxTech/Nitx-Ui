import * as react_jsx_runtime from 'react/jsx-runtime';
import * as React$1 from 'react';
import React__default, { ReactNode, Dispatch, SetStateAction, ComponentType, MouseEvent } from 'react';
import Uppy from '@uppy/core';
import * as zustand from 'zustand';
import * as _tanstack_react_query from '@tanstack/react-query';
import * as class_variance_authority_types from 'class-variance-authority/types';
import { VariantProps } from 'class-variance-authority';
import * as AvatarPrimitive from '@radix-ui/react-avatar';
import * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import * as vaul from 'vaul';
import { Drawer as Drawer$1 } from 'vaul';
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import * as LabelPrimitive from '@radix-ui/react-label';
import * as SelectPrimitive from '@radix-ui/react-select';
import * as SwitchPrimitives from '@radix-ui/react-switch';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import { ClassValue } from 'clsx';

interface ProductSwitcherProps {
    auth_user: number | string;
    profileImage?: string;
    profileName?: string;
}
declare const ProductSwitcher: ({ auth_user, profileImage, profileName, }: ProductSwitcherProps) => react_jsx_runtime.JSX.Element | null;

type MemberRole = "owner" | "manager" | "editor" | "viewer";
interface Member {
    id: string;
    name: string;
    email: string;
    role: MemberRole;
    imageURL?: string;
    joinedAt?: string;
}
interface Invitation {
    id: string;
    email: string;
    role: MemberRole;
    status: "pending" | "accepted";
    createdAt: string;
}
interface SpaceFeature {
    id: string;
    label: string;
    available: boolean;
}
interface ProxySpace {
    space_uuid: string;
    proxyId: string;
    name: string;
    role?: string;
    /** The id of the user who owns the space. Create space gives its creator the role "manager", so this, not role, says who owns it. */
    owner_id?: string;
    total_members?: number;
    totalMembers?: number;
    members_count?: number;
    member_count?: number;
    memberCount?: number;
    members?: unknown[];
    features?: SpaceFeature[];
    uuid?: string;
    avatar?: string;
    image?: string;
    image_url?: string;
    icon?: string;
    last_used_at?: string | number | null;
}
interface SpaceSelectorProps$1 {
    /**
     * The currently active space object
     */
    activeSpace: ProxySpace | undefined;
    /**
     * List of all available spaces
     */
    spaces: ProxySpace[];
    /**
     * Current authenticated user ID (for routing/validation)
     */
    authUser?: string | number;
    /**
     * The signed-in user's id (the same id the spaces list gives as `owner_id`).
     * With it, Members & Numbers shows the management controls only to the
     * space's owner; without it, every control shows and the server refuses
     * what isn't allowed.
     */
    currentUserId?: string;
    /**
     * Callback when a space is selected
     */
    onSpaceSelect: (space: ProxySpace) => void;
    /**
     * Optional: Provide if you want to override internal API calls
     */
    api?: SpaceSelectorApi;
    /**
     * Class name for the trigger button
     */
    className?: string;
    /**
     * Optional custom class name applied directly to the space selector trigger
     */
    triggerClassName?: string;
    /**
     * Whether the sidebar is expanded (visual mode)
     */
    isExpanded?: boolean;
    /**
     * Whether space image upload is enabled (defaults to false until backend persistence ships)
     */
    enableImageUpload?: boolean;
}
interface SpaceSelectorApi {
    /** The current space list from the server. With it, the selector shows each space's latest image even when the host's own list is out of date. */
    fetchSpaces?: () => Promise<ProxySpace[]>;
    createSpace: (name: string, image?: File | string | null) => Promise<ProxySpace>;
    deleteSpace: (id: string) => Promise<void>;
    renameSpace: (id: string, name: string, image?: File | string | null) => Promise<void>;
    updateSpace?: (id: string, data: {
        name?: string;
        image?: File | string | null;
    }) => Promise<void>;
    fetchMembers: (spaceId: string) => Promise<Member[]>;
    fetchInvitations: (spaceId: string) => Promise<Invitation[]>;
    inviteMembers: (spaceId: string, emails: string[], role: MemberRole) => Promise<void>;
    removeMember: (spaceId: string, memberId: string) => Promise<void>;
    updateMemberRole: (spaceId: string, memberId: string, role: MemberRole, email: string) => Promise<void>;
    revokeInvitation: (spaceId: string, inviteId: string) => Promise<void>;
    resendInvitation: (spaceId: string, inviteId: string) => Promise<void>;
    getInviteLink: (spaceId: string, inviteId: string) => Promise<string>;
    fetchStats: () => Promise<{
        screens: number;
        licenses: number;
    }>;
}

/**
 * What General Settings needs to show Space Settings. The modal renders outside
 * the space selector, so the host passes the same values it gives SpaceSelector.
 */
interface SpaceSettingsConfig {
    /** The space currently selected in the dashboard. */
    activeSpace?: ProxySpace | null;
    /** The same api object the dashboard gives SpaceSelector. */
    api?: SpaceSelectorApi;
    /**
     * The signed-in user's id (the id the spaces list gives as `owner_id`). With
     * it, only the space's owner gets the editing and member controls; without
     * it, every control shows and the server refuses what isn't allowed.
     */
    currentUserId?: string;
    /** Whether the space image can be changed. Off until the backend saves space images. */
    enableImageUpload?: boolean;
    /** Reloads the dashboard's spaces after a change, as SpaceSelector's onRefreshSpaces does. */
    onRefreshSpaces?: () => void | Promise<void>;
    /** Called with the updated space after its name or image is saved, so the selector shows it. */
    onSpaceChange?: (space: ProxySpace) => void;
}

type SettingsSectionKey = "profile" | "preferences" | "space" | "plan" | "mcp";
type McpAppTabKey = "claude" | "chatgpt" | "claude-code" | "cursor" | "codex";
interface McpConnectedApp {
    id: string;
    name: string;
    appType?: McpAppTabKey | string;
    scope?: string;
    lastUsed?: string;
    status?: "connected" | "disconnected";
}
interface UpdateBasicInfoPayload {
    language?: string;
    display_mode?: 0 | 1 | 2;
    name?: string;
    last_name?: string;
}
interface DeleteAccountPayload {
    /** Verification code when the host requires email OTP confirmation. */
    code?: string;
}
/** Host-owned data state for one settings section. */
interface SettingsSectionStatus {
    loading?: boolean;
    error?: string | null;
    onRetry?: () => void;
}
interface AccountPreferencesModalProps {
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
    /**
     * MCP server URL. Leave it out: the section then uses NEXT_PUBLIC_MCP_URL,
     * or the API URL of the environment with "/mcp" (see resolveMcpUrl).
     */
    mcpUrl?: string;
    /**
     * Address of the Nitx Development Platform, which holds the guide the agent
     * follows and the manual setup pages. Leave it out: the section then uses
     * NEXT_PUBLIC_NDP_URL. With neither, the prompt carries the server details
     * itself and the Manual setup link is hidden.
     */
    ndpUrl?: string;
    /** @deprecated No longer used: the agent guide names the server. */
    mcpServerName?: string;
    /** Where the Manual setup link goes. Defaults to the AI guides on the Nitx Development Platform. */
    mcpDocsUrl?: string;
    /** The first request under "Then try asking" (defaults to one that fits `platform`). */
    mcpStarterPrompt?: string;
    /** Connected AI apps. The Connected apps card shows only when this is passed. */
    connectedMcpApps?: McpConnectedApp[];
    /** Optional handler to disconnect a connected AI app. */
    onDisconnectMcpApp?: (appId: string) => Promise<unknown>;
    /** @deprecated No longer used: the section has no per-app buttons. */
    onMcpStartCreating?: (app: McpAppTabKey) => void;
    /**
     * Shows the Space Settings section for the dashboard's selected space: its
     * image and name, then its members and invitations. Pass the values the
     * dashboard gives SpaceSelector. Left out, the section is hidden. Loading and
     * load errors for the space go through `sectionStatus.space`.
     */
    spaceSettings?: SpaceSettingsConfig;
}
declare const displayModeToTheme: (displayMode: unknown) => "light" | "dark" | "system";
declare const themeToDisplayMode: (theme: "light" | "dark" | "system") => 0 | 1 | 2;
declare function cookieDomain(): string;
declare function readThemeCookie(): "light" | "dark" | "system" | null;
declare function writeThemeCookie(theme: "light" | "dark" | "system"): void;
declare function readLanguageCookie(): "ar" | "en" | null;
declare function writeLanguageCookie(lang: string): void;
/**
 * Splits a joined display name into first and last name on the first space.
 * Used only when the host did not supply them separately; the user sees both
 * fields pre-filled and can correct the split before saving.
 */
declare function splitDisplayName(name?: string | null): {
    firstName: string;
    lastName: string;
};
declare function callUpdateBasicInfo(payload: UpdateBasicInfoPayload, options?: {
    apiClient?: any;
    apiUrl?: string;
    onUpdateUser?: (payload: UpdateBasicInfoPayload) => Promise<unknown>;
}): Promise<any>;
declare function AccountPreferencesModal({ open, onOpenChange, authUser, user, plan, showPlan, platform, language: controlledLanguage, onLanguageChange, theme: controlledTheme, onThemeChange, onManageAccount, myNitxUrl, apiUrl, apiClient, onUpdateUser, showDeleteAccount, requiresDeleteVerificationCode, onRequestDeleteAccountCode, onDeleteAccount, showMcp, mcpUrl: mcpUrlProp, ndpUrl, mcpDocsUrl, mcpStarterPrompt, connectedMcpApps, onDisconnectMcpApp, sectionStatus, spaceSettings, }: AccountPreferencesModalProps): react_jsx_runtime.JSX.Element;

interface UserAccountProps {
    accounts: {
        id: string;
        name: string;
        /**
         * Separate first/last name from the session (`name` / `last_name`).
         * Lets the settings modal edit the name on every product; without them
         * the modal splits `name` on the first space.
         */
        firstName?: string | null;
        lastName?: string | null;
        email: string;
        /**
         * The session's `img_path`: an absolute URL or a bare S3 object key.
         * Keys are resolved against `avatarBaseUrl`. Empty/null shows the
         * initials fallback without firing a request.
         */
        imageUrl?: string | null;
        active: boolean;
    }[];
    /**
     * Base URL that bare `img_path` object keys are resolved against. Defaults
     * to the Nitx S3 bucket; override only if a product stores pictures
     * elsewhere.
     */
    avatarBaseUrl?: string;
    isExpanded: boolean;
    auth_user: string | number;
    /**
     * Absolute URL the auth service sends the user back to after they finish
     * signing in to another account (the "Add another account" entry).
     *
     * REQUIRED. Each dashboard passes the page the user is on so they land back
     * on the product they started from instead of the auth service's default
     * landing page (My Nitx):
     *
     *   authCallbackUrl={typeof window !== "undefined" ? window.location.href : ""}
     *
     * The guard keeps SSR safe; the value is only read after mount, and the
     * component throws then if it is missing or not an absolute http(s) URL.
     * The host must be on nitx-auth's NEXT_PUBLIC_TRUSTED_CALLBACK_HOSTS.
     * See docs/user-account-auth-callback.md.
     */
    authCallbackUrl: string;
    showPlan?: boolean;
    platform?: "studio" | "my-nitx" | "signage" | string;
    onOpenSettings?: () => void;
    onSettingsClick?: () => void;
    settingsHref?: string;
    preferencesOpen?: boolean;
    onPreferencesOpenChange?: (open: boolean) => void;
    accountPreferencesProps?: Partial<AccountPreferencesModalProps>;
    apiClient?: any;
    apiUrl?: string;
    onUpdateUser?: AccountPreferencesModalProps["onUpdateUser"];
    onDeleteAccount?: AccountPreferencesModalProps["onDeleteAccount"];
    onRequestDeleteAccountCode?: AccountPreferencesModalProps["onRequestDeleteAccountCode"];
    showDeleteAccount?: AccountPreferencesModalProps["showDeleteAccount"];
}
/**
 * Validates the post-login callback URL that every dashboard must provide.
 * Throws so a missing/invalid value surfaces immediately during development
 * and in CI instead of silently sending users to the auth default landing.
 */
declare const assertAuthCallbackUrl: (value: unknown) => string;
/** Builds the "Add another account" href understood by nitx-auth. */
declare const buildAddAccountHref: (authCallbackUrl: string, authUrl?: string | undefined) => string;
declare const UserAccount: ({ accounts, avatarBaseUrl, isExpanded, auth_user, authCallbackUrl, showPlan, platform, onOpenSettings, onSettingsClick, settingsHref, preferencesOpen, onPreferencesOpenChange, accountPreferencesProps, apiClient, apiUrl, onUpdateUser, onDeleteAccount, onRequestDeleteAccountCode, showDeleteAccount, }: UserAccountProps) => react_jsx_runtime.JSX.Element | null;

/**
 * The API stores a user's picture as `img_path`, which is sometimes an
 * absolute URL and sometimes a bare object key in the Nitx S3 bucket. Rendering
 * the key as-is resolves it against the dashboard's own origin, 404s, and the
 * avatar silently falls back to initials. Studio already resolves keys through
 * this bucket; every other product rendered the raw value, which is why the
 * picture "sometimes" did not show.
 */
declare const DEFAULT_AVATAR_BASE_URL = "https://nitx-v2.s3.eu-west-1.amazonaws.com";
/**
 * Turns an `img_path` value into something an `<img>` can load.
 *
 * - Empty / null / whitespace -> `undefined` (lets the initials fallback show
 *   without firing a request for "/undefined").
 * - Absolute (`http://`, `https://`, `//`), `data:` and `blob:` URLs, and
 *   same-origin paths starting with `/` are returned untouched.
 * - Anything else is treated as an object key under `baseUrl`.
 */
declare function resolveAvatarUrl(path: string | null | undefined, baseUrl?: string): string | undefined;

interface SpaceBrowserClasses {
    className?: string;
    internalContainerStyle?: string;
    searchStyle?: string;
    spacesContainerStyle?: string;
    spaceCardStyle?: string;
}
interface SpaceBrowserProps {
    browserClassNames?: SpaceBrowserClasses;
    isLoading?: boolean;
    error?: string | null;
    onFail?: () => void;
}
declare const SpaceBrowser: (props: SpaceBrowserProps) => react_jsx_runtime.JSX.Element;

interface MembersManagerProps {
    /** The space to invite members into */
    spaceId: string;
    /**
     * API implementation provided by the library consumer. When it can fetch
     * members, the form flags emails that already belong to the space.
     */
    api?: Pick<SpaceSelectorApi, "inviteMembers"> & Partial<Pick<SpaceSelectorApi, "fetchMembers">>;
    /** Emails already in the space, if the caller has them loaded */
    existingMemberEmails?: string[];
    /** Pre-fill a specific email address */
    initialEmail?: string;
    /** Pre-select a specific role */
    initialRole?: MemberRole;
    /** Called after invitations are sent successfully */
    onSuccess?: () => void;
    /** Called when the user clicks Cancel */
    onCancel?: () => void;
}
/**
 * MembersManager
 *
 * A fully self-contained member-invitation UI.
 * It does NOT depend on the SpaceSelectorContext and can be embedded
 * anywhere — inside a modal, a sidebar panel, a settings page, etc.
 */
declare const MembersManager: ({ spaceId, api: apiProp, initialEmail, initialRole, existingMemberEmails, onSuccess, onCancel, }: MembersManagerProps) => react_jsx_runtime.JSX.Element | null;

interface SpaceSelectorProps {
    spaces: ProxySpace[];
    activeSpace: ProxySpace | undefined;
    onSpaceSelect: (space: ProxySpace) => void;
    api?: SpaceSelectorApi;
    authUser?: string | number;
    /**
     * The signed-in user's id (the same id the spaces list gives as `owner_id`).
     * With it, Members & Numbers shows the management controls only to the
     * space's owner; without it, every control shows and the server refuses
     * what isn't allowed.
     */
    currentUserId?: string;
    isExpanded?: boolean;
    className?: string;
    triggerClassName?: string;
    onRefreshSpaces?: () => void | Promise<void>;
    showtype?: "DropDown" | "Browser" | "SpaceManager";
    browserClassNames?: SpaceBrowserClasses;
    isLoading?: boolean;
    error?: string | null;
    onFail?: () => void;
    MembersManager?: MembersManagerProps;
    enableImageUpload?: boolean;
}
declare const SpaceSelector: (props: SpaceSelectorProps) => react_jsx_runtime.JSX.Element;

interface SpaceSelectorContextType {
    activeSpace: ProxySpace | undefined;
    spaces: ProxySpace[];
    sortedSpaces?: ProxySpace[];
    rawSpaces?: ProxySpace[];
    isExpanded: boolean;
    className?: string;
    triggerClassName?: string;
    setActiveSpace: (space: ProxySpace) => void;
    refreshSpaces: () => void | Promise<void>;
    recordRecentSpace?: (space: ProxySpace) => void;
    activeModal: string | null;
    setModal: (modal: string | null) => void;
    modalProps: any;
    setModalProps: Dispatch<SetStateAction<any>>;
    api?: SpaceSelectorApi;
    authUser?: string | number;
    currentUserId?: string;
    recentMap?: Record<string, number>;
    enableImageUpload?: boolean;
    isLoading?: boolean;
    error?: string | null;
    onFail?: () => void;
}
declare const useOptionalSpaceSelector: () => SpaceSelectorContextType | undefined;
declare const useSpaceSelector: () => SpaceSelectorContextType;
interface SpaceSelectorProviderProps {
    children: ReactNode;
    activeSpace: ProxySpace | undefined;
    spaces: ProxySpace[];
    onSpaceSelect: (space: ProxySpace) => void;
    onRefreshSpaces?: () => void | Promise<void>;
    authUser?: string | number;
    currentUserId?: string;
    api?: SpaceSelectorApi;
    isExpanded?: boolean;
    className?: string;
    triggerClassName?: string;
    enableImageUpload?: boolean;
    isLoading?: boolean;
    error?: string | null;
    onFail?: () => void;
}
declare const SpaceSelectorProvider: ({ children, activeSpace, spaces, onSpaceSelect, onRefreshSpaces, authUser, currentUserId, api, isExpanded, className, triggerClassName, enableImageUpload, isLoading, error, onFail, }: SpaceSelectorProviderProps) => react_jsx_runtime.JSX.Element;

declare const createSpaceSelectorApi: (client: any) => SpaceSelectorApi;

declare const SPACE_RECENT_STORAGE_PREFIX = "nitx_space_last_used_";
declare const SPACE_RECENT_EVENT_NAME = "nitx-space-recent-updated";
/**
 * Returns the primary identifier for a space (space_uuid, proxyId, or uuid).
 */
declare function getSpaceIdentifier(space: ProxySpace | undefined | null): string;
/**
 * Derives a storage key for recent spaces scoped to the authenticated user.
 */
declare function getRecentSpacesStorageKey(authUser?: string | number): string;
/**
 * Retrieves the map of space identifiers to epoch timestamps from localStorage.
 */
declare function getRecentSpacesMap(authUser?: string | number): Record<string, number>;
/**
 * Records space usage timestamp in localStorage and dispatches a notification event.
 */
declare function recordSpaceUsage(spaceOrId: ProxySpace | string | undefined | null, authUser?: string | number, timestamp?: number): Record<string, number>;
/**
 * Removes a space from the recent spaces tracking map.
 */
declare function removeSpaceRecent(spaceOrId: ProxySpace | string | undefined | null, authUser?: string | number): Record<string, number>;
/**
 * Resolves the latest last-used timestamp for a space from backend and local records.
 */
declare function getSpaceTimestamp(space: ProxySpace, recentMap: Record<string, number>): number;
/**
 * Checks if two space objects refer to the same space.
 */
declare function isSameSpace(a: ProxySpace | undefined | null, b: ProxySpace | undefined | null): boolean;
/**
 * Sorts spaces by last used (most recent first).
 * - Spaces with timestamps are placed first in descending order.
 * - Spaces never used maintain a stable order after used ones.
 * - Own spaces and invited spaces are sorted together as one unified list.
 */
declare function sortSpacesByLastUsed(spaces: ProxySpace[], recentMap?: Record<string, number>, activeSpace?: ProxySpace): ProxySpace[];

declare const getSpaceImageUrl: (space?: Partial<ProxySpace> | null, overrideUrl?: string | null) => string | undefined;
declare const getSpaceInitials: (name?: string | null) => string;

interface SpaceAvatarProps {
    space?: Partial<ProxySpace> | null;
    name?: string;
    spaceName?: string;
    imageUrl?: string | null;
    className?: string;
    imageClassName?: string;
    fallbackClassName?: string;
    size?: "xs" | "sm" | "md" | "lg" | "xl" | "custom";
    fallbackType?: "initials" | "icon" | "cardBuilding";
}

declare const SpaceAvatar: ({ space, name, spaceName, imageUrl, className, imageClassName, fallbackClassName, size, fallbackType, }: SpaceAvatarProps) => react_jsx_runtime.JSX.Element;

interface SpaceAvatarUploadProps {
    currentImageUrl?: string | null;
    spaceName?: string;
    onImageChange: (file: File | null, previewUrl: string | null) => void;
    disabled?: boolean;
    className?: string;
    size?: "md" | "lg" | "xl";
    showRemoveButton?: boolean;
}
declare const SpaceAvatarUpload: ({ currentImageUrl, spaceName, onImageChange, disabled, className, size, showRemoveButton, }: SpaceAvatarUploadProps) => react_jsx_runtime.JSX.Element;

interface MembersAndNumbersProps {
    spaceId: string;
    spaceName?: string;
    spaceImage?: string | null;
    enableImageUpload?: boolean;
    api?: SpaceSelectorApi;
    isOpen?: boolean;
    onRefreshSpaces?: () => void | Promise<void>;
    onSpaceNameChange?: (spaceName: string) => void;
    onSpaceImageChange?: (imageUrl?: string) => void;
    /**
     * The signed-in user's role in this space ("owner", "manager", ...). Roles
     * that can't manage the space see the members read-only: no invite, role
     * menu, Remove, invitation actions or rename. Leave it out to show every
     * control, as before; pass null when the user is known but their role isn't,
     * to keep the space read-only. resolveSpaceRole works it out from the
     * space's owner_id.
     */
    currentUserRole?: string | null;
    /**
     * The space's owner_id. The member with this id is shown as Owner with a
     * locked role, whatever role the server stores for them. Leave it out to
     * show the stored roles, as before.
     */
    ownerId?: string | null;
    /**
     * "tabs" (default) is the full-height Members and Settings layout of the
     * space selector's modal. "embedded" stacks the space's image and name above
     * the members, sized to its content, for a host panel that scrolls on its
     * own (General Settings).
     */
    layout?: "tabs" | "embedded";
}
declare const MembersAndNumbers: ({ spaceId, spaceName, spaceImage, enableImageUpload, api, isOpen, onRefreshSpaces, onSpaceNameChange, onSpaceImageChange, currentUserRole, ownerId, layout, }: MembersAndNumbersProps) => react_jsx_runtime.JSX.Element | null;

/** The member role a value names ("Owner", " owner "...), or undefined when it isn't one. */
declare function toMemberRole(value: unknown): MemberRole | undefined;
/**
 * Whether a member can manage the space: invite, change roles, remove members,
 * handle invitations and rename it. Only the Owner can today, matching what the
 * server allows.
 *
 * - `undefined`: the caller doesn't know the role, so every control shows and
 *   the server refuses what isn't allowed (the behaviour before roles).
 * - `null`: the caller knows who is signed in but couldn't work out their role,
 *   so the space stays read-only.
 */
declare function canManageSpace(role: unknown): boolean;
/**
 * The signed-in user's role in a space, for MembersAndNumbers' currentUserRole.
 *
 * Ownership is the space's owner: the user whose id is the space's `owner_id`.
 * The role on the space doesn't say it, because Create space gives its creator
 * the role "manager".
 *
 * - No `userId`: undefined, so every control shows as before.
 * - `ownerId` matches `userId`: "owner".
 * - Otherwise the space's role, never "owner", or null when it isn't one, so
 *   the space stays read-only.
 */
declare function resolveSpaceRole({ role, ownerId, userId, }: {
    role?: unknown;
    ownerId?: unknown;
    userId?: unknown;
}): MemberRole | null | undefined;

interface ErrorStateProps {
    /** Short description text shown below the icon */
    message: string;
    /** Optional heading — defaults to "Couldn't load data" */
    title?: string;
    /** Called when the user clicks the retry button. If omitted the button is hidden. */
    onRetry?: () => void;
    /** Label for the retry button — defaults to "Try again" */
    retryLabel?: string;
}
declare const ErrorState: ({ message, title, onRetry, retryLabel, }: ErrorStateProps) => react_jsx_runtime.JSX.Element;

type TabId = "Assets" | "Links" | "Apps" | "Sequences" | "Layout" | "Channels" | "Canvas";
interface Folder$1 {
    id: string;
    name: string;
    parent_id?: string | null;
    assets_count?: number;
}
interface Asset$1 {
    uuid: string;
    name: string;
    type: "image" | "video" | "document" | "link";
    is_ready: boolean;
    created_at: string;
    image?: {
        thumbnail_path: string;
    };
    video?: {
        thumbnail_path: string;
    };
    document?: {
        mime_type: string;
    };
    link?: {
        thumbnail_url?: string;
    };
}
interface CanvasAsset {
    id: number;
    uuid: string;
    name: string;
    type: "canvas";
    is_ready: boolean;
    created_at: string;
    updated_at: string;
    canvas?: any;
    assetable?: any;
}
interface Layout {
    uuid: string;
    name: string;
}
interface Sequence {
    id: string;
    name: string;
    total_duration?: string;
}
interface Channel {
    id: string;
    name: string;
    isPublished?: boolean;
}
interface App {
    id: string;
    name: string;
    icon_url?: string;
}
interface AppInstance {
    id: string;
    name: string;
    app_name: string;
    app_icon_url?: string;
    app_id: string;
    raw?: any;
}
type ContentItem = (Asset$1 & {
    screenable_type?: never;
}) | (Layout & {
    type: "layout";
    screenable_type: "layout";
}) | (Sequence & {
    type: "sequence";
    screenable_type: "sequence";
}) | (Channel & {
    type: "channel";
    screenable_type: "channel";
}) | {
    type: "app";
    screenable_type: "app";
    uuid: string;
    name: string;
    instanceId: string;
    app_id: string;
    app?: any;
    is_ready: true;
    duration: object;
    created_at: string;
    updated_at: string;
} | (CanvasAsset & {
    screenable_type: "asset";
});
interface ContentBrowserApi {
    fetchAssets(folderId?: string | null): Promise<{
        assets: Asset$1[];
        folders: Folder$1[];
    }>;
    fetchLayouts(): Promise<Layout[]>;
    fetchSequences(): Promise<Sequence[]>;
    fetchChannels(): Promise<Channel[]>;
    fetchApps(spaceUuid: string): Promise<App[]>;
    fetchAppInstances(spaceUuid: string, appId: string): Promise<AppInstance[]>;
    fetchCanvasAssets(): Promise<CanvasAsset[]>;
}
interface AddContentModalProps {
    open: boolean;
    onClose: () => void;
    onSelect: (items: ContentItem[]) => void;
    api: ContentBrowserApi;
    spaceUuid: string;
    /** Tabs to display. Defaults to all six tabs. */
    allowedTabs?: TabId[];
    /** Called when the Upload button is clicked. Consumer controls the UploadModal. */
    onUploadClick?: () => void;
    /** Restrict asset selection to a single item. */
    singleSelect?: boolean;
    /**
     * Optional next step shown under the empty state, for example a link to the
     * consumer's Assets page. Not shown when a list fails to load.
     */
    emptyAction?: {
        label: string;
        onClick: () => void;
    };
}
interface UploadModalProps {
    open: boolean;
    onClose: () => void;
    /** TUS upload endpoint, e.g. `${NEXT_PUBLIC_API_URL}/api/tus` */
    uploadEndpoint: string;
    accessToken: string;
    spaceUuid: string;
    currentFolderUuid?: string;
    /**
     * Uppy companion URL for Dropbox/Google Drive. Defaults to "http://localhost:3020".
     * An empty string means there is none: only device uploads are offered.
     */
    companionUrl?: string;
    onUploadComplete?: () => void;
}

declare const AddContentModal: ({ open, onClose, onSelect, api, spaceUuid, allowedTabs, onUploadClick, singleSelect, emptyAction, }: AddContentModalProps) => react_jsx_runtime.JSX.Element;

declare const UploadModal: ({ open, onClose, uploadEndpoint, accessToken, spaceUuid, currentFolderUuid, companionUrl, onUploadComplete, }: UploadModalProps) => react_jsx_runtime.JSX.Element;

declare const createContentBrowserApi: (client: any) => ContentBrowserApi;

interface AssetImagesMap {
    clock: string;
    folder: string;
    pdf: string;
    doc: string;
    ppt: string;
    xls: string;
    videoPlay: string;
    linkFallback: string;
}
declare const DEFAULT_ASSET_IMAGES: AssetImagesMap;

type AssetType = "image" | "video" | "document" | "link" | "app" | "canvas";
type AssetImage = {
    uuid: string;
    mime_type: string;
    original_path?: string;
    compressed_path?: string;
    thumbnail_path?: string;
    size: string;
    created_at: string;
    updated_at: string;
};
type AssetVideo = {
    uuid: string;
    mime_type: string;
    duration: number;
    original_path?: string;
    compressed_path?: string;
    thumbnail_path?: string;
    size: string;
    created_at: string;
    updated_at: string;
};
type AssetDocument = {
    uuid: string;
    mime_type: string;
    original_path: string;
    thumbnail_path?: string;
    size: string;
    created_at: string;
    updated_at: string;
};
type AssetLink = {
    uuid: string;
    thumbnail_url: string;
    url: string;
    is_qr_code: boolean;
    qr_code_position: string;
    created_at: string;
};
type AssetApp = {
    type: string;
    hour?: number;
    minute?: number;
    second?: number;
    countdown_duration?: number;
    config?: {
        duration?: number;
    };
};
type AssetCanvas = {
    id: number;
    uuid: string;
    name: string;
    size: string;
    content: string;
    created_at: string;
    updated_at: string;
};
type Asset = {
    id: string;
    uuid: string;
    folder_id: number | null;
    name: string;
    is_ready: boolean;
    created_at: string;
    updated_at: string;
} & ({
    type: "image";
    image: AssetImage;
} | {
    type: "video";
    video: AssetVideo;
} | {
    type: "document";
    document: AssetDocument;
} | {
    type: "link";
    link: AssetLink;
} | {
    type: "app";
    app: AssetApp;
} | {
    type: "canvas";
    canvas: AssetCanvas;
});
type Folder = {
    id: string;
    space_id: string;
    parent_id: string | null;
    name: string;
    is_corrupted: boolean;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
    children?: Folder[];
    assets_count: number;
    depth?: number;
};
type Path = {
    id: string | null;
    label: string;
};
type LinkDetail = {
    uuid: string;
    url: string;
    thumbnail_url?: string;
    is_qr_code: boolean;
    qr_code_position: string;
    created_at?: string;
    updated_at?: string;
};
type LinkInput = {
    url: string;
    is_qr_code: boolean;
    qr_code_position: string;
    space_uuid?: string;
};
/**
 * Everything the assets UI needs from the backend. Create one with
 * `createAssetsApi(axios)` and extend via spread-and-override, exactly like
 * `createSpaceSelectorApi`. Every method is implemented against the shared
 * Laravel API; feature flags only gate which parts of the UI render.
 */
interface AssetsApi {
    fetchAssetsAndFolders(folderUuid?: string | null): Promise<{
        assets: Asset[];
        folders: Folder[];
    }>;
    /** Flat, folderless listing. Supports the backend `?types=` filter. */
    fetchAssets(params?: {
        types?: AssetType[];
    }): Promise<Asset[]>;
    deleteAssets(uuids: string[]): Promise<void>;
    renameAsset(uuid: string, name: string): Promise<void>;
    moveAssets(uuids: string[], destinationUuid: string | null): Promise<void>;
    downloadAsset(uuid: string): Promise<Blob>;
    createFolder(name: string, parentId: string | null): Promise<Folder>;
    updateFolder(id: string, patch: {
        name?: string;
        parent_id?: string | null;
    }): Promise<void>;
    deleteFolder(id: string): Promise<void>;
    deleteFolders(ids: string[]): Promise<void>;
    downloadFolderContents(id: string): Promise<Blob>;
    fetchLink(uuid: string): Promise<LinkDetail>;
    createLink(input: LinkInput): Promise<LinkDetail>;
    updateLink(uuid: string, input: Partial<LinkInput>): Promise<void>;
    /**
     * Whether a URL can be embedded in an iframe. Browsers can't read
     * X-Frame-Options cross-origin, so this needs a consumer-side proxy
     * (signage ships one at /api/check-iframe-access). When omitted, the
     * link editor treats every valid URL as embeddable.
     */
    checkIframeAccess?(url: string): Promise<boolean>;
    fetchCanvases(): Promise<Asset[]>;
}
interface AssetsFeatureFlags {
    /** Folder tree + breadcrumbs. `false` = flat listing of every asset in the space. Default: true. */
    folders?: boolean;
    /** The "links" asset type: links tab, create/edit link flows. Default: false. */
    links?: boolean;
    /** The "canvas" asset type tab. Default: false. */
    canvas?: boolean;
    /** Dragging assets onto folder cards to move them. Default: false. */
    dragDrop?: boolean;
    /** Upload button + upload modal. Default: true. */
    upload?: boolean;
}
interface AssetsUploadConfig {
    /** TUS endpoint, e.g. `${NEXT_PUBLIC_API_URL}/api/tus`. */
    endpoint: string;
    /**
     * Uppy Companion URL for Dropbox / Google Drive imports. An empty string
     * means there is none: only device uploads are offered.
     */
    companionUrl?: string;
    /** Getter, not a value — tokens refresh between renders. */
    getAccessToken: () => string | undefined;
    /** Bytes. Default 1 GiB. */
    maxFileSize?: number;
    /** Uppy `allowedFileTypes`. Defaults to `ALLOWED_ASSET_UPLOAD_FILE_TYPES`. */
    allowedFileTypes?: string[];
}
/**
 * Route hooks for flows that live on their own pages in the consumer app.
 * Required only when `features.links` is enabled.
 */
interface AssetsNavigation {
    toLinkNew: () => void;
    toLinkEdit: (uuid: string) => void;
    fromLinksBack: () => void;
}

interface AssetsProviderProps {
    /**
     * Axios-like client carrying Authorization + X-Space-Uuid. The provider
     * builds the standard AssetsApi from it — the zero-config path.
     */
    client?: any;
    /** Full custom api. Overrides `client`; use for spread-and-override setups. */
    api?: AssetsApi;
    /** Scopes the react-query cache; queries are disabled while undefined. */
    spaceUuid: string | undefined;
    features?: AssetsFeatureFlags;
    /**
     * Upload transport. `endpoint` defaults to `${NEXT_PUBLIC_API_URL}/api/tus`
     * and `companionUrl` to `NEXT_PUBLIC_COMPANION_URL`, so most apps only
     * pass `getAccessToken`.
     */
    upload?: Partial<AssetsUploadConfig>;
    /** Required when `features.links` is enabled. */
    navigation?: AssetsNavigation;
    /** Override any of the bundled card/preview images. */
    images?: Partial<AssetImagesMap>;
    /**
     * PDF previewing. `workerSrc` points pdf.js at a worker copy; it defaults to
     * a CDN build matching the bundled version, so only a host that has to
     * self-host (offline or a strict script policy) needs to set it.
     */
    documentPreview?: AssetsDocumentPreviewConfig;
    /** Defaults to `true` when the app language is Arabic. */
    rtl?: boolean;
    children: React$1.ReactNode;
}
interface AssetsDocumentPreviewConfig {
    /** Absolute or app-relative URL of `pdf.worker.min.mjs`. */
    workerSrc?: string;
}
interface AssetsConfig {
    api: AssetsApi;
    spaceUuid: string | undefined;
    features: Required<AssetsFeatureFlags>;
    upload?: AssetsUploadConfig;
    navigation?: AssetsNavigation;
    images: AssetImagesMap;
    documentPreview?: AssetsDocumentPreviewConfig;
    rtl: boolean;
}
declare function AssetsProvider({ client, api, spaceUuid, features, upload, navigation, images, documentPreview, rtl, children, }: AssetsProviderProps): react_jsx_runtime.JSX.Element;
declare function useAssetsConfig(): AssetsConfig;
declare function useOptionalAssetsConfig(): AssetsConfig | null;

/**
 * Icon-button treatment for the asset and folder cards.
 *
 * The options ellipsis used to carry `className="icon"`, a utility the library
 * never ships: only Signage and Reach define `.icon` in their own
 * `globals.css`, so on Ads, Publisher and Studio the button had no hit area,
 * no hover and no focus ring. The geometry here is a 28px square with a
 * hover surface and a focus ring, so the control looks and behaves the same
 * in every dashboard.
 *
 * Exported so a host styling its own `renderAssetActions` buttons matches the
 * ellipsis beside them.
 */
declare const assetCardIconButtonClass: string;

type AxiosLike = {
    get: (url: string, config?: any) => Promise<any>;
    post: (url: string, body?: any, config?: any) => Promise<any>;
    put: (url: string, body?: any, config?: any) => Promise<any>;
    delete: (url: string, config?: any) => Promise<any>;
};
declare function createAssetsApi(client: AxiosLike): AssetsApi;

/**
 * Video uploads are intentionally extension-restricted to MP4 until the
 * backend compression pipeline can safely normalize other video containers.
 * Consumers whose backend policy differs (e.g. reach allows QuickTime) pass
 * their own list via `AssetsUploadConfig.allowedFileTypes`.
 */
declare const ALLOWED_ASSET_UPLOAD_FILE_TYPES: readonly ["image/png", "image/jpeg", "image/jpg", "image/gif", ".mp4", "application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/vnd.openxmlformats-officedocument.presentationml.presentation", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"];
interface UploadMessages {
    fileUploadedSuccessfully: string;
    filesWillAppear: string;
    pleaseTryAgain: string;
    processingUploads: string;
    uploadFailed: string;
    /**
     * Shown instead of uploadFailed when the server refuses the upload (403).
     * Optional so existing callers keep working; they get uploadFailed.
     */
    noUploadPermission?: string;
}
interface CreateAssetUploaderOptions {
    accessToken: string;
    /** Without one, Google Drive and Dropbox are left out. */
    companionUrl?: string;
    currentFolderUuid?: string;
    messages: UploadMessages;
    onClose: () => void;
    onUploadComplete: () => void;
    spaceUuid: string;
    uploadEndpoint: string;
    maxFileSize?: number;
    allowedFileTypes?: string[];
    /**
     * Set by a caller that shows its own queue (the upload modal). Failures are
     * then left to that queue: a batch with a failed file doesn't close the
     * modal, and a failure isn't also announced in a toast. A refused upload
     * (403) still gets its one permission toast.
     */
    inlineQueue?: boolean;
}
/**
 * Creates the configured asset uploader used by the upload modal.
 *
 * Keeping restrictions and transport configuration together ensures local,
 * Dropbox, and Google Drive selections all follow the same upload policy.
 */
declare function createAssetUploader({ accessToken, companionUrl, currentFolderUuid, messages, onClose, onUploadComplete, spaceUuid, uploadEndpoint, maxFileSize, allowedFileTypes, inlineQueue, }: CreateAssetUploaderOptions): Uppy;

type AssetsTab = "all" | "media" | "document" | "link";
type AssetsViewType = "grid" | "list" | "grid-list";
/** The header's "Filter" menu: how folders and assets are ordered. */
type AssetsSortBy = "last_added" | "oldest" | "name_asc" | "name_desc";
interface AssetsStoreState {
    path: Path[];
    setPath: (value: Path[]) => void;
    addPath: (value: Path) => void;
    activeTab: AssetsTab;
    setActiveTab: (value: AssetsTab) => void;
    viewType: AssetsViewType;
    setViewType: (value: AssetsViewType) => void;
    sortBy: AssetsSortBy;
    setSortBy: (value: AssetsSortBy) => void;
    activeDirectory: Folder | null;
    setActiveDirectory: (value: Folder | null) => void;
    renamingItemId: string | null;
    setRenamingItemId: (value: string | null) => void;
    /** id of the card whose options menu is open — at most one at a time. */
    openMenuId: string | null;
    setOpenMenuId: (value: string | null) => void;
    reset: () => void;
}
declare const useAssetsStore: zustand.UseBoundStore<zustand.StoreApi<AssetsStoreState>>;

declare const assetKeys: {
    all: (spaceUuid: string | null | undefined) => readonly ["assets", string];
    list: (spaceUuid: string | null | undefined, folderId: string | null) => readonly ["assets", string, "list", string | null];
};
declare function useAssetsQuery(folderId: string | null, options?: {
    enabled?: boolean;
}): _tanstack_react_query.UseQueryResult<{
    assets: Asset[];
    folders: Folder[];
}, Error>;
declare function useDeleteAssetMutation(folderId: string | null): _tanstack_react_query.UseMutationResult<void, Error, string[], {
    previousData: unknown;
}>;
declare function useCreateFolderMutation(folderId: string | null): _tanstack_react_query.UseMutationResult<Folder, Error, {
    name: string;
    parentId: string | null;
}, {
    previousData: unknown;
}>;
declare function useDeleteFolderMutation(folderId: string | null): _tanstack_react_query.UseMutationResult<void, Error, string, {
    previousData: unknown;
}>;
declare function useBulkDeleteFoldersMutation(folderId: string | null): _tanstack_react_query.UseMutationResult<void, Error, string[], unknown>;
declare function useRenameAssetMutation(folderId: string | null): _tanstack_react_query.UseMutationResult<void, Error, {
    id: string;
    name: string;
}, unknown>;
declare function useRenameFolderMutation(folderId: string | null): _tanstack_react_query.UseMutationResult<void, Error, {
    id: string;
    name: string;
    parentId: string | null;
}, unknown>;
declare function useMoveAssetMutation(folderId: string | null): _tanstack_react_query.UseMutationResult<{
    destinationId: string | null;
}, Error, {
    uuids: string[];
    destinationId: string | null;
}, unknown>;
declare function useMoveFolderMutation(folderId: string | null): _tanstack_react_query.UseMutationResult<{
    parentId: string | null;
}, Error, {
    id: string;
    parentId: string | null;
}, unknown>;

interface UseLazyLoadingOptions {
    itemsPerBatch?: number;
    rootMargin?: string;
    threshold?: number;
}
interface UseLazyLoadingReturn<T> {
    visibleItems: T[];
    loadingMore: boolean;
    hasMore: boolean;
    loadMore: () => void;
    reset: () => void;
    observerRef: React.RefObject<HTMLDivElement | null>;
}
declare function useLazyLoading<T>(items: T[], options?: UseLazyLoadingOptions): UseLazyLoadingReturn<T>;

interface AssetsBrowserProps {
    className?: string;
    /**
     * Reports the localized page title so the consumer can surface it in its
     * own topbar (signage renders it in a custom topbar component).
     */
    onTitleChange?: (title: string) => void;
    /** Consumer-public empty state illustrations per tab. */
    emptyStateImages?: Partial<Record<"media" | "document" | "link", string>>;
    /** Extra per-asset action buttons (e.g. signage's "send to screen"). */
    renderAssetActions?: (asset: Asset) => React__default.ReactNode;
    /** Extra folder dropdown menu items (e.g. signage's "create sequence"). */
    renderFolderMenuItems?: (folder: Folder) => React__default.ReactNode;
    /**
     * Opens the consumer's own create-link screen. Without it, Create Link opens
     * the bundled modal. Only used when `features.links` is enabled.
     */
    onCreateLinkClick?: () => void;
}
declare const AssetsBrowser: ({ className, onTitleChange, emptyStateImages, renderAssetActions, renderFolderMenuItems, onCreateLinkClick, }: AssetsBrowserProps) => react_jsx_runtime.JSX.Element;

interface AssetsTabbarProps {
    className?: string;
    sticky?: boolean;
}
declare const AssetsTabbar: ({ className, sticky }: AssetsTabbarProps) => react_jsx_runtime.JSX.Element;

interface AssetsPathProps {
    className?: string;
}
/**
 * Responsive breadcrumb component for the assets module. Reads the shared
 * breadcrumb path from the assets store.
 */
declare const AssetsPath: React__default.FC<AssetsPathProps>;

interface AssetsUploadModalProps {
    open: boolean;
    onClose: () => void;
    /** Override the destination folder; defaults to the browser's current folder. */
    folderUuid?: string | null;
    /** Called after a successful upload batch, in addition to query invalidation. */
    onUploadComplete?: () => void;
}
/**
 * Controlled upload modal. All transport configuration (endpoint, token,
 * space, restrictions) comes from the AssetsProvider's `upload` config, so
 * consumers can also mount this outside the assets browser (e.g. reach's
 * email-builder flow) with just `open`/`onClose`.
 *
 * Uppy keeps doing the transport (tus, resumable, Google Drive and Dropbox
 * through Companion); every control on screen is drawn here.
 */
declare function AssetsUploadModal({ open, onClose, folderUuid, onUploadComplete, }: AssetsUploadModalProps): react_jsx_runtime.JSX.Element | null;

interface LinkEditorTitleInfo {
    title: string;
    subtitle: string;
    isLoading: boolean;
}
type LinkEditorProps = ({
    mode: "create";
} | {
    mode: "edit";
    linkUuid: string;
}) & {
    className?: string;
    /**
     * Reports the page title (link name + created-at line) so the consumer can
     * surface it in its own topbar/header chrome.
     */
    onTitleChange?: (info: LinkEditorTitleInfo) => void;
};
/**
 * Page-content component for the link create/edit flows. Consumers render it
 * from their own route shells (e.g. signage's `assets/links/[id]/page.tsx`)
 * and provide navigation via the AssetsProvider's `navigation` config —
 * saving or cancelling calls `navigation.fromLinksBack()` in create mode.
 */
declare const LinkEditor: (props: LinkEditorProps) => react_jsx_runtime.JSX.Element;

interface SidebarNavItem$1 {
    id: string;
    label: string;
    icon: ReactNode;
    /** Renders a link (via `LinkComponent`). Mutually exclusive with `onSelect`. */
    href?: string;
    /** Renders a button. */
    onSelect?: () => void;
    active?: boolean;
    /** Small pill shown after the label, e.g. "Soon". */
    badge?: string;
    disabled?: boolean;
    /**
     * Replaces the default grey hover surface, e.g. `hover:bg-[#305DFD]/10`
     * for a tool whose icon carries its own colour. The icon also lifts on hover.
     */
    accentClassName?: string;
    /**
     * Collapsed rail only: paint the whole control with this class (a tool's
     * colour) so it matches the active-item footprint, and show
     * `collapsedIcon` (the white glyph, sized like every other rail icon)
     * instead of `icon`.
     */
    collapsedFillClassName?: string;
    collapsedIcon?: ReactNode;
}
interface SidebarNavGroup {
    id: string;
    /** Uppercase section label; hidden when the rail is collapsed. */
    label?: string;
    items: SidebarNavItem$1[];
    /** Draw a hairline above this group (used for the tools section). */
    dividerAbove?: boolean;
}
interface SidebarLinkProps {
    href: string;
    className?: string;
    children: ReactNode;
    onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
    "aria-current"?: "page";
}
/** Injected so the core never imports next/link (or any router). */
type SidebarLinkComponent = ComponentType<SidebarLinkProps>;
type SidebarDirection = "ltr" | "rtl";

/** Every clickable rail control shares this footprint. */
declare const RAIL_CONTROL = "size-9 rounded-[10px]";
interface SidebarShellProps {
    collapsed: boolean;
    dir?: SidebarDirection;
    /** Logo row, toggle, etc. Rendered above the scrollable body. */
    header?: ReactNode;
    /** Scrollable middle: navigation, selectors. */
    children: ReactNode;
    /** Pinned to the bottom: credits, account. */
    footer?: ReactNode;
    className?: string;
}
/**
 * The sidebar frame. Owns background, border, padding and the
 * header / scroll body / footer stacking; knows nothing about routes.
 * Width is the parent's job (e.g., CSS variable or width utility).
 * The same `gap-3` separates header, body sections and footer so the rhythm
 * is identical at every root font-size.
 */
declare function SidebarShell({ collapsed, dir, header, children, footer, className, }: SidebarShellProps): react_jsx_runtime.JSX.Element;
interface SidebarToggleProps {
    collapsed: boolean;
    onToggle: () => void;
    /** Accessible name, e.g. "Collapse sidebar" / "Expand sidebar". */
    label: string;
    dir?: SidebarDirection;
    className?: string;
}
/** Panel-toggle button for the expanded header (inline icon, no icon-library dependency). */
declare function SidebarToggle({ collapsed, onToggle, label, dir, className, }: SidebarToggleProps): react_jsx_runtime.JSX.Element;
interface SidebarBrandToggleProps {
    /** The brand mark shown at rest (collapsed rail). */
    mark: ReactNode;
    onToggle: () => void;
    label: string;
    dir?: SidebarDirection;
    className?: string;
}
/**
 * Collapsed-rail header: the brand mark and the expand control are one
 * button — the mark shows at rest and cross-fades into the panel icon on
 * hover/focus; clicking expands the sidebar.
 */
declare function SidebarBrandToggle({ mark, onToggle, label, dir, className, }: SidebarBrandToggleProps): react_jsx_runtime.JSX.Element;

interface SidebarNavProps {
    groups: SidebarNavGroup[];
    collapsed: boolean;
    dir?: SidebarDirection;
    LinkComponent?: SidebarLinkComponent;
    className?: string;
}
declare function SidebarNav({ groups, collapsed, dir, LinkComponent, className, }: SidebarNavProps): react_jsx_runtime.JSX.Element;

interface SidebarNavItemProps {
    item: SidebarNavItem$1;
    collapsed: boolean;
    dir?: SidebarDirection;
    LinkComponent?: SidebarLinkComponent;
}
/** Hover surface shared by rows and their collapsed tooltips. */
declare const RAIL_HOVER = "bg-neutral-100 dark:bg-zinc-800";
/** One nav row. A single class list serves both the expanded and collapsed rail. */
declare function SidebarNavItem({ item, collapsed, dir, LinkComponent, }: SidebarNavItemProps): react_jsx_runtime.JSX.Element;

interface SidebarCreditsCardProps {
    collapsed: boolean;
    /** e.g. "Credits remaining" */
    label: string;
    /** Swapped in on hover when expanded; the action button label when collapsed. */
    hoverLabel?: string;
    /** Formatted value, e.g. "1,250". */
    value: string;
    /** 0–100 fill for the progress bar; omit to hide the bar. */
    percent?: number | null;
    icon: ReactNode;
    onClick?: () => void;
    dir?: SidebarDirection;
    className?: string;
}
declare function SidebarCreditsCard({ collapsed, label, hoverLabel, value, percent, icon, onClick, dir, className, }: SidebarCreditsCardProps): react_jsx_runtime.JSX.Element;

type AdBlockerStorageType = "session" | "local" | "memory";
type AdBlockerDetectionReason = "network_probe_blocked" | "dom_probe_hidden" | "script_blocked"
/**
 * The probes could not decide: the network was too slow to answer inside
 * the timeout, the page's Content Security Policy refused the bait
 * requests, or the ad hosts were refused without a cosmetic-filter hit
 * (browser tracking protection such as Safari's on iOS looks exactly like
 * that). Never treated as a blocker.
 */
 | "inconclusive" | "none";
/** What happened to one probe request. */
type AdBlockerProbeOutcome = "reachable" | "blocked" | "timeout" | "csp";
interface AdBlockerDetectionResult {
    /** True if ad blocking was actively detected */
    isBlocked: boolean;
    /** True if the browser or device appears offline */
    isOffline: boolean;
    /** The specific vector that triggered detection */
    reason: AdBlockerDetectionReason;
    /** Timestamp of detection */
    timestamp: number;
    /** Raw probe outcomes, for logging why a verdict was reached. */
    details?: {
        /** The DOM bait was collapsed by a cosmetic filter. */
        domHidden: boolean;
        /** One outcome per bait URL, in the order they were probed. */
        network: AdBlockerProbeOutcome[];
        /**
         * The browser identified itself as Brave, whose built-in Shields refuse
         * ad hosts. Accepted as confirmation of a network-only result.
         */
        braveShields?: boolean;
    };
}
interface AdBlockerDetectorOptions {
    /**
     * Probe timeout in milliseconds (default: 4000ms). A probe that runs out
     * of time is inconclusive, never a blocker.
     */
    timeoutMs?: number;
    /**
     * Custom bait URL to test network blocking against.
     * Defaults to standard Google Ads script endpoint.
     */
    baitUrl?: string;
    /**
     * Several bait URLs; every one must be refused for a "blocked" verdict.
     * Overrides `baitUrl`. Defaults to two Google ad script endpoints.
     */
    baitUrls?: string[];
    /**
     * Optional custom connectivity test URL.
     */
    connectivityTestUrl?: string;
}
interface UseAdBlockerOptions extends AdBlockerDetectorOptions {
    /**
     * Whether to check automatically on mount (default: true).
     */
    autoCheck?: boolean;
    /**
     * Storage type used to persist user dismissal (default: "session").
     */
    storageType?: AdBlockerStorageType;
    /**
     * Key used for dismissal storage (default: "nitx_adblocker_dismissed").
     */
    storageKey?: string;
    /**
     * A positive result is re-run after this pause and only reported when it
     * holds both times (default: 1500ms). 0 reports the first result as is.
     */
    confirmDelayMs?: number;
    /**
     * While blocked, re-run detection on this cadence and whenever the tab
     * regains focus, so the notice clears itself once the blocker is off
     * (default: 15000ms). 0 disables the background cadence.
     */
    recheckIntervalMs?: number;
    /**
     * Callback fired when an ad blocker is detected.
     */
    onDetected?: (result: AdBlockerDetectionResult) => void;
    /**
     * Callback fired after manual or automatic recheck.
     */
    onRecheck?: (result: AdBlockerDetectionResult) => void;
}
interface AdBlockerState extends AdBlockerDetectionResult {
    /** True if checking is in progress */
    isChecking: boolean;
    /** True if user has dismissed the notice */
    isDismissed: boolean;
    /** Trigger a fresh detection check */
    check: () => Promise<AdBlockerDetectionResult>;
    /** Dismiss the notice */
    dismiss: () => void;
    /** Reset dismissal status */
    resetDismissal: () => void;
}
interface AdBlockerPageProps {
    /** Custom heading (defaults to "Ad blocker detected") */
    title?: string;
    /** Custom allow URL (defaults to "https://nitx.io") */
    allowUrl?: string;
    /** Custom target service name (defaults to "the AppLovin Ads dashboard") */
    serviceName?: string;
    /** Full custom description override if needed */
    description?: string;
    /** Whether to show a subtle recheck button below the description (default: false) */
    showRecheckButton?: boolean;
    /** Additional container class name */
    className?: string;
    /** Fired when recheck is triggered */
    onRecheck?: () => void;
}
interface AdBlockerNoticeProps {
    /**
     * Visual presentation style.
     * - "page": Full-screen design page with centered badge and watermark (default design)
     * - "banner": Top or inline slim alert banner
     * - "card": Boxed widget with squircle corners
     * - "dialog": Modal dialog overlay
     * Defaults to "page".
     */
    variant?: "page" | "banner" | "card" | "dialog";
    /** Custom heading */
    title?: string;
    /** Custom description */
    description?: string;
    /** Custom allow URL for page variant (defaults to "https://nitx.io") */
    allowUrl?: string;
    /** Custom target service name for page variant (defaults to "the AppLovin Ads dashboard") */
    serviceName?: string;
    /**
     * List of product-specific capabilities impacted by blocking.
     * If omitted, uses localized default capabilities.
     */
    affectedFeatures?: string[];
    /** Custom instructions content or component */
    customInstructions?: ReactNode;
    /** Whether to display the recheck button (default: true for banner/card/dialog, false for page) */
    showRecheckButton?: boolean;
    /** Whether to display the dismiss button (default: true for banner/card/dialog, false for page) */
    showDismissButton?: boolean;
    /** Whether to show expandable allowlist guide (default: true for banner/card/dialog) */
    showInstructions?: boolean;
    /** Storage type used for dismissal (default: "session") */
    storageType?: AdBlockerStorageType;
    /** Storage key for dismissal (default: "nitx_adblocker_dismissed") */
    storageKey?: string;
    /** Force display notice for testing or storybook regardless of detection */
    forceShow?: boolean;
    /** Additional class names */
    className?: string;
    /** Fired when dismissed */
    onDismiss?: () => void;
    /** Fired after recheck */
    onRecheck?: (result: AdBlockerDetectionResult) => void;
}

/**
 * Checks whether the browser is definitely offline according to navigator.
 */
declare function isBrowserOffline(): boolean;
/**
 * Probes whether the DOM is actively applying cosmetic ad filtering rules.
 *
 * Ad blockers inject stylesheets that hide elements carrying the standard
 * EasyList bait classes. A bait and a control element are inserted side by
 * side: the test is positive only when the bait is collapsed while the
 * control, which differs solely by class names, is not. That rules out
 * every ancestor-level cause (a hidden body, a transition, a print
 * stylesheet) that used to read as a blocker.
 *
 * The elements are 10x10px rather than 1x1px, so fractional browser zoom
 * cannot round a visible box down to zero.
 */
declare function testDomCosmeticFiltering(): boolean;
/**
 * Performs a multi-vector ad blocker detection check.
 *
 * The verdict is `isBlocked: true` only when the evidence cannot be
 * explained by anything other than a blocker:
 *
 * 1. Offline, or a general connectivity probe that fails, is never a blocker.
 * 2. Every bait endpoint must be rejected outright. One reachable endpoint
 *    clears the check; a timeout or a CSP refusal makes it inconclusive.
 * 3. Refused ad hosts alone are not enough. Browser tracking protection
 *    (Safari's Advanced Tracking Protection on iOS, Firefox and Edge strict
 *    modes) refuses the same hosts with no ad blocker installed, and that
 *    used to lock every iPhone out of the dashboards. The network vector is
 *    confirmed only by a signal tracking protection cannot produce: a
 *    cosmetic-filter hit on the DOM bait, or the browser being Brave (whose
 *    Shields are the blocker). Otherwise the result is `inconclusive`.
 * 4. A cosmetic-filter hit on the DOM bait counts only while no ad endpoint
 *    was reachable, since a reachable network means ad scripts will load.
 *
 * Safe in SSR and hydration environments.
 */
declare function detectAdBlocker(options?: AdBlockerDetectorOptions): Promise<AdBlockerDetectionResult>;

declare function useAdBlocker(options?: UseAdBlockerOptions): AdBlockerState;

interface AdBlockerInstructionsProps {
    className?: string;
}
declare const AdBlockerInstructions: React__default.FC<AdBlockerInstructionsProps>;

/**
 * 12-lobed smooth scalloped badge icon matching the official Nitx ad-blocker design.
 */
declare const AdBlockerBadgeIcon: React__default.FC<{
    className?: string;
}>;
/**
 * Full-screen Ad Blocker detected design page.
 * Features centered scalloped info badge, title, localized instructions,
 * and the oversized Nitx brand watermark.
 */
declare const AdBlockerPage: React__default.FC<AdBlockerPageProps>;

interface NitxLogoWatermarkProps extends React__default.SVGProps<SVGSVGElement> {
    className?: string;
}
/**
 * Scalable vector Nitx wordmark used for background watermarks and brand display.
 */
declare const NitxLogoWatermark: React__default.FC<NitxLogoWatermarkProps>;

declare const AdBlockerNotice: React__default.FC<AdBlockerNoticeProps>;

/** A button on an error page. Give it an `href` to render a link instead. */
interface ErrorPageAction {
    /** Overrides the default label. */
    label?: string;
    href?: string;
    onClick?: () => void;
    disabled?: boolean;
}
/** Props every error page accepts. */
interface ErrorPageBaseProps {
    /** Overrides the default headline. */
    title?: string;
    /** Overrides the default supporting text. */
    description?: string;
    /** "en" or "ar". Follows i18next by default; set it in apps that don't use i18next. */
    language?: string;
    className?: string;
}
interface ErrorPageProps extends ErrorPageBaseProps {
    title: string;
    description: string;
    /** Image URL, or the object Next.js returns for an imported image. */
    illustration: string | {
        src: string;
    };
    /** HTTP status drawn in the illustration, read out by screen readers. */
    status?: number;
    primaryAction?: ErrorPageAction & {
        label: string;
    };
    secondaryAction?: ErrorPageAction & {
        label: string;
    };
    /** Short message announced below the buttons, such as a failed retry. */
    notice?: React__default.ReactNode;
}
interface NotFoundPageProps extends ErrorPageBaseProps {
    /** Where "Back to home" goes. Defaults to "/". */
    homeHref?: string;
}
interface SessionExpiredPageProps extends ErrorPageBaseProps {
    /** Signs the user in again. */
    signIn: ErrorPageAction;
}
interface AccessDeniedPageProps extends ErrorPageBaseProps {
    /**
     * The default description mentions both actions. Pass your own
     * `description` when you leave one out.
     */
    requestAccess?: ErrorPageAction;
    switchAccount?: ErrorPageAction;
}
interface InvalidLinkPageProps extends ErrorPageBaseProps {
    /** Asks for a new link. */
    requestLink: ErrorPageAction;
}
/** Pages whose only action is trying again. */
interface RetryPageProps extends ErrorPageBaseProps {
    /** Runs on "Try again", e.g. `reset` in error.tsx. Reloads the page by default. */
    onRetry?: () => void;
}
interface TooManyRequestsPageProps extends RetryPageProps {
    /** Seconds from the `Retry-After` header. The button counts down, then unlocks. */
    retryAfter?: number;
}

/**
 * Full-screen error layout: logo, illustration, headline, supporting text and
 * up to two actions. Apps normally use a ready-made page such as NotFoundPage;
 * use this one directly for an error the library has no page for.
 */
declare const ErrorPage: React__default.FC<ErrorPageProps>;

/** 401: the session ended and the user has to sign in again. */
declare const SessionExpiredPage: React__default.FC<SessionExpiredPageProps>;
/** 403: the user is signed in but may not see this page. */
declare const AccessDeniedPage: React__default.FC<AccessDeniedPageProps>;
/** 404: the page doesn't exist. */
declare const NotFoundPage: React__default.FC<NotFoundPageProps>;
/** An invitation, reset or share link that is invalid or has expired. */
declare const InvalidLinkPage: React__default.FC<InvalidLinkPageProps>;
/** 429: too many requests. Counts down `retryAfter` before allowing a retry. */
declare const TooManyRequestsPage: React__default.FC<TooManyRequestsPageProps>;
/** 500, and any unexpected error an error boundary catches. */
declare const ServerErrorPage: React__default.FC<RetryPageProps>;
/** 502: a server got an invalid response from another one. */
declare const BadGatewayPage: React__default.FC<RetryPageProps>;
/** 503: the service is down for a short while. */
declare const ServiceUnavailablePage: React__default.FC<RetryPageProps>;
/** 504: a server took too long to answer. */
declare const GatewayTimeoutPage: React__default.FC<RetryPageProps>;
/** The browser has no connection. Its illustration is embedded, so it shows offline. */
declare const OfflinePage: React__default.FC<RetryPageProps>;

interface SearchShortcut {
    /** Keys as printed on the keyboard, one per <kbd>. */
    keys: readonly string[];
    /** Value for `aria-keyshortcuts`. */
    aria: string;
}
type PlatformNavigator = Pick<Navigator, "platform"> & {
    userAgentData?: {
        platform?: string;
    };
};
/** macOS, iOS and iPadOS (which reports itself as a Mac). */
declare function isApplePlatform(nav: PlatformNavigator): boolean;
declare const searchShortcut: (apple: boolean) => SearchShortcut;
type ShortcutEvent = Pick<KeyboardEvent, "key" | "code" | "metaKey" | "ctrlKey" | "altKey" | "shiftKey">;
declare function isSearchShortcut(event: ShortcutEvent, apple: boolean): boolean;

/** What a source reports on each render. */
interface SearchSourceState<T> {
    items: readonly T[];
    /** First load in flight. The dialog says so without hiding other sources. */
    loading?: boolean;
    /** This source failed. The others still show, and `retry` is offered. */
    failed?: boolean;
    retry?: () => void;
}
/**
 * One kind of thing search can find, supplied by the host.
 *
 * The package owns the dialog, the shortcut, the ranking, the grouping, the
 * keyboard and the states. A product owns what it has and where that opens,
 * which is this.
 *
 * `useItems` is called as a hook, once per render, in array order, so the
 * array of sources must be stable: same sources in the same order every
 * render. Define it at module scope, or memoise it.
 */
interface SearchSource<T = any> {
    /** Stable identifier, also the group key. */
    kind: string;
    /** Group heading, already translated by the host. */
    label: string;
    /** Most rows to show in this group. Defaults to 8. */
    limit?: number;
    /**
     * Show this source before anything is typed. Suggestions, in effect.
     * Sources that have to be fetched are better left out of the empty state.
     */
    initial?: boolean;
    useItems: () => SearchSourceState<T>;
    /** Unique within the source. */
    getKey: (item: T) => string;
    /** The text a query is matched against. */
    getText: (item: T) => string;
    /** The row's contents. The option chrome around it is supplied. */
    renderRow: (item: T) => React$1.ReactNode;
    onOpen: (item: T) => void;
    /**
     * Reorders items for the empty state, where there is no query to rank by:
     * putting the current space first, for instance.
     */
    sortInitial?: (items: readonly T[]) => readonly T[];
}
/** One row, flattened so the keyboard can walk the whole list. */
interface SearchHit {
    /** `kind:key`. */
    id: string;
    kind: string;
    render: () => React$1.ReactNode;
    open: () => void;
}
interface SearchGroup {
    kind: string;
    label: string;
    hits: SearchHit[];
}
interface SearchResults {
    /** Only the groups with something in them, in source order. */
    groups: SearchGroup[];
    /** Every hit, in the order the groups show them. */
    hits: SearchHit[];
    /** Some source is loading its first page. */
    loading: boolean;
    /** Some source failed. */
    failed: boolean;
    /** Retries only the sources that failed. */
    retry: () => void;
}

interface GlobalSearch {
    /**
     * Opens search. When it is dismissed without choosing anything, focus
     * returns to `returnFocusTo`, or to whatever had focus when it opened.
     */
    openSearch: (returnFocusTo?: HTMLElement | null) => void;
    /** This platform's shortcut; null until hydrated, since only the browser knows it. */
    shortcut: SearchShortcut | null;
}
declare function useGlobalSearch(): GlobalSearch;
interface GlobalSearchProviderProps {
    /**
     * What search can find, in the order the groups should appear. Must be
     * stable: each source's `useItems` is a hook. Define it at module scope or
     * memoise it.
     */
    sources: readonly SearchSource<any>[];
    /** Defaults to `true` when the app language is Arabic. */
    rtl?: boolean;
    children: React$1.ReactNode;
}
/**
 * Global search: the dialog, its shortcut, and `useGlobalSearch` for whatever
 * opens it.
 *
 * The package owns all of that. What a product can find, and where each
 * result opens, comes in through `sources`.
 */
declare function GlobalSearchProvider({ sources, rtl, children, }: GlobalSearchProviderProps): react_jsx_runtime.JSX.Element;

/** Opens search. The full field, for an expanded sidebar. */
declare function SearchTrigger({ className }: {
    className?: string;
}): react_jsx_runtime.JSX.Element;
/** Compact trigger for a collapsed rail or a narrow screen, where there is no shortcut to show. */
declare function SearchIconTrigger({ className }: {
    className?: string;
}): react_jsx_runtime.JSX.Element;

interface SearchResultRowProps {
    id: string;
    active: boolean;
    onActivate: () => void;
    onChoose: () => void;
    children: React$1.ReactNode;
}
/**
 * One listbox option: the chrome around whatever a source renders.
 *
 * The pointer moves the active row rather than adding a hover style of its
 * own, so mouse and keyboard share one highlight and there is never a second
 * row looking selected. Mouse down is prevented so the field keeps focus and
 * goes on driving the list.
 */
declare function SearchResultRow({ id, active, onActivate, onChoose, children, }: SearchResultRowProps): react_jsx_runtime.JSX.Element;
/**
 * The usual row body: a title with an optional second line, both clipped.
 * A source can ignore this and render whatever it likes.
 */
declare function SearchResultText({ title, detail, }: {
    title: string;
    detail?: string;
}): react_jsx_runtime.JSX.Element;
/** A 44px leading tile, for a source's icon or thumbnail. */
declare function SearchResultIcon({ className, children, }: {
    className?: string;
    children: React$1.ReactNode;
}): react_jsx_runtime.JSX.Element;

/**
 * Runs the host's sources against a query and returns grouped, ranked rows.
 *
 * Groups keep the order the sources were given, so a product decides what
 * comes first. Before anything is typed only the sources marked `initial`
 * show, which keeps the empty state to things already in memory rather than
 * a list of everything.
 *
 * Nothing here is memoised. Ranking is a substring match over lists that are
 * already in the browser, and it has to re-run on every keystroke anyway; a
 * memo keyed on anything cheap enough to compare would have gone stale on a
 * rename, which is worse than the work it saved.
 *
 * `sources` must be stable: each source's `useItems` is a hook, and they are
 * called in array order.
 */
declare function useSearchEngine(sources: readonly SearchSource<any>[], query: string): SearchResults;

declare function normalizeSearchText(text: string): string;
/**
 * How well `text` matches a query already passed through
 * `normalizeSearchText`: 0 exact, 1 prefix, 2 start of a later word,
 * 3 inside a word, null no match.
 */
declare function matchRank(text: string, query: string): number | null;
/**
 * The items whose text matches `query`, best match first. Ties keep their
 * input order (sort is stable), so pre-sorted lists stay sorted within a
 * rank. An empty query returns every item.
 */
declare function rankMatches<T>(items: readonly T[], query: string, getText: (item: T) => string): T[];

declare const buttonVariants: (props?: ({
    variant?: "default" | "link" | "destructive" | "outline" | "secondary" | "ghost" | null | undefined;
    size?: "default" | "sm" | "lg" | "icon" | null | undefined;
} & class_variance_authority_types.ClassProp) | undefined) => string;
interface ButtonProps extends React$1.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
    asChild?: boolean;
}
declare const Button: React$1.ForwardRefExoticComponent<ButtonProps & React$1.RefAttributes<HTMLButtonElement>>;

declare function Skeleton({ className, ...props }: React__default.HTMLAttributes<HTMLDivElement>): react_jsx_runtime.JSX.Element;

declare const Card: React$1.ForwardRefExoticComponent<React$1.HTMLAttributes<HTMLDivElement> & React$1.RefAttributes<HTMLDivElement>>;
declare const CardHeader: React$1.ForwardRefExoticComponent<React$1.HTMLAttributes<HTMLDivElement> & React$1.RefAttributes<HTMLDivElement>>;
declare const CardTitle: React$1.ForwardRefExoticComponent<React$1.HTMLAttributes<HTMLDivElement> & React$1.RefAttributes<HTMLDivElement>>;
declare const CardDescription: React$1.ForwardRefExoticComponent<React$1.HTMLAttributes<HTMLDivElement> & React$1.RefAttributes<HTMLDivElement>>;
declare const CardContent: React$1.ForwardRefExoticComponent<React$1.HTMLAttributes<HTMLDivElement> & React$1.RefAttributes<HTMLDivElement>>;
declare const CardFooter: React$1.ForwardRefExoticComponent<React$1.HTMLAttributes<HTMLDivElement> & React$1.RefAttributes<HTMLDivElement>>;

declare const Avatar: React$1.ForwardRefExoticComponent<Omit<AvatarPrimitive.AvatarProps & React$1.RefAttributes<HTMLSpanElement>, "ref"> & React$1.RefAttributes<HTMLSpanElement>>;
declare const AvatarImage: React$1.ForwardRefExoticComponent<Omit<AvatarPrimitive.AvatarImageProps & React$1.RefAttributes<HTMLImageElement>, "ref"> & React$1.RefAttributes<HTMLImageElement>>;
declare const AvatarFallback: React$1.ForwardRefExoticComponent<Omit<AvatarPrimitive.AvatarFallbackProps & React$1.RefAttributes<HTMLSpanElement>, "ref"> & React$1.RefAttributes<HTMLSpanElement>>;

declare const Checkbox: React$1.ForwardRefExoticComponent<Omit<CheckboxPrimitive.CheckboxProps & React$1.RefAttributes<HTMLButtonElement>, "ref"> & React$1.RefAttributes<HTMLButtonElement>>;

declare const Dialog: React$1.FC<DialogPrimitive.DialogProps>;
declare const DialogTrigger: React$1.ForwardRefExoticComponent<DialogPrimitive.DialogTriggerProps & React$1.RefAttributes<HTMLButtonElement>>;
declare const DialogPortal: React$1.FC<DialogPrimitive.DialogPortalProps>;
declare const DialogClose: React$1.ForwardRefExoticComponent<DialogPrimitive.DialogCloseProps & React$1.RefAttributes<HTMLButtonElement>>;
declare const modalOverlayClassName = "fixed inset-0 z-[9999] bg-black/20 backdrop-blur-sm";
declare const dialogOverlayClassName = "fixed inset-0 z-[9999] bg-black/20 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0";
declare const DialogOverlay: React$1.ForwardRefExoticComponent<Omit<DialogPrimitive.DialogOverlayProps & React$1.RefAttributes<HTMLDivElement>, "ref"> & React$1.RefAttributes<HTMLDivElement>>;
declare const DialogContent: React$1.ForwardRefExoticComponent<Omit<DialogPrimitive.DialogContentProps & React$1.RefAttributes<HTMLDivElement>, "ref"> & {
    overlayClassName?: string;
    showCloseButton?: boolean;
    closeButtonClassName?: string;
    hideClose?: boolean;
} & React$1.RefAttributes<HTMLDivElement>>;
declare const DialogHeader: {
    ({ className, ...props }: React$1.HTMLAttributes<HTMLDivElement>): react_jsx_runtime.JSX.Element;
    displayName: string;
};
declare const DialogFooter: {
    ({ className, ...props }: React$1.HTMLAttributes<HTMLDivElement>): react_jsx_runtime.JSX.Element;
    displayName: string;
};
declare const DialogTitle: React$1.ForwardRefExoticComponent<Omit<DialogPrimitive.DialogTitleProps & React$1.RefAttributes<HTMLHeadingElement>, "ref"> & React$1.RefAttributes<HTMLHeadingElement>>;
declare const DialogDescription: React$1.ForwardRefExoticComponent<Omit<DialogPrimitive.DialogDescriptionProps & React$1.RefAttributes<HTMLParagraphElement>, "ref"> & React$1.RefAttributes<HTMLParagraphElement>>;

declare const Drawer: {
    ({ shouldScaleBackground, ...props }: React$1.ComponentProps<typeof Drawer$1.Root>): react_jsx_runtime.JSX.Element;
    displayName: string;
};
declare const DrawerTrigger: React$1.ForwardRefExoticComponent<DialogPrimitive.DialogTriggerProps & React$1.RefAttributes<HTMLButtonElement>>;
declare const DrawerPortal: typeof vaul.Portal;
declare const DrawerClose: React$1.ForwardRefExoticComponent<DialogPrimitive.DialogCloseProps & React$1.RefAttributes<HTMLButtonElement>>;
declare const DrawerOverlay: React$1.ForwardRefExoticComponent<Omit<Omit<DialogPrimitive.DialogOverlayProps & React$1.RefAttributes<HTMLDivElement>, "ref"> & React$1.RefAttributes<HTMLDivElement>, "ref"> & React$1.RefAttributes<HTMLDivElement>>;
declare const DrawerContent: React$1.ForwardRefExoticComponent<Omit<Omit<DialogPrimitive.DialogContentProps & React$1.RefAttributes<HTMLDivElement>, "ref"> & React$1.RefAttributes<HTMLDivElement>, "ref"> & {
    overlayClassName?: string;
} & React$1.RefAttributes<HTMLDivElement>>;
declare const DrawerHeader: {
    ({ className, ...props }: React$1.HTMLAttributes<HTMLDivElement>): react_jsx_runtime.JSX.Element;
    displayName: string;
};
declare const DrawerFooter: {
    ({ className, ...props }: React$1.HTMLAttributes<HTMLDivElement>): react_jsx_runtime.JSX.Element;
    displayName: string;
};
declare const DrawerTitle: React$1.ForwardRefExoticComponent<Omit<DialogPrimitive.DialogTitleProps & React$1.RefAttributes<HTMLHeadingElement>, "ref"> & React$1.RefAttributes<HTMLHeadingElement>>;
declare const DrawerDescription: React$1.ForwardRefExoticComponent<Omit<DialogPrimitive.DialogDescriptionProps & React$1.RefAttributes<HTMLParagraphElement>, "ref"> & React$1.RefAttributes<HTMLParagraphElement>>;

declare const DropdownMenu: React$1.FC<DropdownMenuPrimitive.DropdownMenuProps>;
declare const DropdownMenuTrigger: React$1.ForwardRefExoticComponent<DropdownMenuPrimitive.DropdownMenuTriggerProps & React$1.RefAttributes<HTMLButtonElement>>;
declare const DropdownMenuGroup: React$1.ForwardRefExoticComponent<DropdownMenuPrimitive.DropdownMenuGroupProps & React$1.RefAttributes<HTMLDivElement>>;
declare const DropdownMenuPortal: React$1.FC<DropdownMenuPrimitive.DropdownMenuPortalProps>;
declare const DropdownMenuSub: React$1.FC<DropdownMenuPrimitive.DropdownMenuSubProps>;
declare const DropdownMenuRadioGroup: React$1.ForwardRefExoticComponent<DropdownMenuPrimitive.DropdownMenuRadioGroupProps & React$1.RefAttributes<HTMLDivElement>>;
declare const DropdownMenuSubTrigger: React$1.ForwardRefExoticComponent<Omit<DropdownMenuPrimitive.DropdownMenuSubTriggerProps & React$1.RefAttributes<HTMLDivElement>, "ref"> & {
    inset?: boolean;
} & React$1.RefAttributes<HTMLDivElement>>;
declare const DropdownMenuSubContent: React$1.ForwardRefExoticComponent<Omit<DropdownMenuPrimitive.DropdownMenuSubContentProps & React$1.RefAttributes<HTMLDivElement>, "ref"> & React$1.RefAttributes<HTMLDivElement>>;
declare const DropdownMenuContent: React$1.ForwardRefExoticComponent<Omit<DropdownMenuPrimitive.DropdownMenuContentProps & React$1.RefAttributes<HTMLDivElement>, "ref"> & React$1.RefAttributes<HTMLDivElement>>;
declare const DropdownMenuItem: React$1.ForwardRefExoticComponent<Omit<DropdownMenuPrimitive.DropdownMenuItemProps & React$1.RefAttributes<HTMLDivElement>, "ref"> & {
    inset?: boolean;
} & React$1.RefAttributes<HTMLDivElement>>;
declare const DropdownMenuCheckboxItem: React$1.ForwardRefExoticComponent<Omit<DropdownMenuPrimitive.DropdownMenuCheckboxItemProps & React$1.RefAttributes<HTMLDivElement>, "ref"> & React$1.RefAttributes<HTMLDivElement>>;
declare const DropdownMenuRadioItem: React$1.ForwardRefExoticComponent<Omit<DropdownMenuPrimitive.DropdownMenuRadioItemProps & React$1.RefAttributes<HTMLDivElement>, "ref"> & React$1.RefAttributes<HTMLDivElement>>;
declare const DropdownMenuLabel: React$1.ForwardRefExoticComponent<Omit<DropdownMenuPrimitive.DropdownMenuLabelProps & React$1.RefAttributes<HTMLDivElement>, "ref"> & {
    inset?: boolean;
} & React$1.RefAttributes<HTMLDivElement>>;
declare const DropdownMenuSeparator: React$1.ForwardRefExoticComponent<Omit<DropdownMenuPrimitive.DropdownMenuSeparatorProps & React$1.RefAttributes<HTMLDivElement>, "ref"> & React$1.RefAttributes<HTMLDivElement>>;
declare const DropdownMenuShortcut: {
    ({ className, ...props }: React$1.HTMLAttributes<HTMLSpanElement>): react_jsx_runtime.JSX.Element;
    displayName: string;
};

declare const Input: React$1.ForwardRefExoticComponent<Omit<React$1.DetailedHTMLProps<React$1.InputHTMLAttributes<HTMLInputElement>, HTMLInputElement>, "ref"> & React$1.RefAttributes<HTMLInputElement>>;

declare const Label: React$1.ForwardRefExoticComponent<Omit<LabelPrimitive.LabelProps & React$1.RefAttributes<HTMLLabelElement>, "ref"> & VariantProps<(props?: class_variance_authority_types.ClassProp | undefined) => string> & React$1.RefAttributes<HTMLLabelElement>>;

declare const Select: React$1.FC<SelectPrimitive.SelectProps>;
declare const SelectGroup: React$1.ForwardRefExoticComponent<SelectPrimitive.SelectGroupProps & React$1.RefAttributes<HTMLDivElement>>;
declare const SelectValue: React$1.ForwardRefExoticComponent<SelectPrimitive.SelectValueProps & React$1.RefAttributes<HTMLSpanElement>>;
declare const SelectTrigger: React$1.ForwardRefExoticComponent<Omit<SelectPrimitive.SelectTriggerProps & React$1.RefAttributes<HTMLButtonElement>, "ref"> & React$1.RefAttributes<HTMLButtonElement>>;
declare const SelectScrollUpButton: React$1.ForwardRefExoticComponent<Omit<SelectPrimitive.SelectScrollUpButtonProps & React$1.RefAttributes<HTMLDivElement>, "ref"> & React$1.RefAttributes<HTMLDivElement>>;
declare const SelectScrollDownButton: React$1.ForwardRefExoticComponent<Omit<SelectPrimitive.SelectScrollDownButtonProps & React$1.RefAttributes<HTMLDivElement>, "ref"> & React$1.RefAttributes<HTMLDivElement>>;
declare const SelectContent: React$1.ForwardRefExoticComponent<Omit<SelectPrimitive.SelectContentProps & React$1.RefAttributes<HTMLDivElement>, "ref"> & React$1.RefAttributes<HTMLDivElement>>;
declare const SelectLabel: React$1.ForwardRefExoticComponent<Omit<SelectPrimitive.SelectLabelProps & React$1.RefAttributes<HTMLDivElement>, "ref"> & React$1.RefAttributes<HTMLDivElement>>;
declare const SelectItem: React$1.ForwardRefExoticComponent<Omit<SelectPrimitive.SelectItemProps & React$1.RefAttributes<HTMLDivElement>, "ref"> & React$1.RefAttributes<HTMLDivElement>>;
declare const SelectSeparator: React$1.ForwardRefExoticComponent<Omit<SelectPrimitive.SelectSeparatorProps & React$1.RefAttributes<HTMLDivElement>, "ref"> & React$1.RefAttributes<HTMLDivElement>>;

declare const Switch: React$1.ForwardRefExoticComponent<Omit<SwitchPrimitives.SwitchProps & React$1.RefAttributes<HTMLButtonElement>, "ref"> & React$1.RefAttributes<HTMLButtonElement>>;

declare const TooltipProvider: React$1.FC<TooltipPrimitive.TooltipProviderProps>;
declare const Tooltip: React$1.FC<TooltipPrimitive.TooltipProps>;
declare const TooltipTrigger: React$1.ForwardRefExoticComponent<TooltipPrimitive.TooltipTriggerProps & React$1.RefAttributes<HTMLButtonElement>>;
declare const TooltipContent: React$1.ForwardRefExoticComponent<Omit<TooltipPrimitive.TooltipContentProps & React$1.RefAttributes<HTMLDivElement>, "ref"> & React$1.RefAttributes<HTMLDivElement>>;

interface TabBarItem {
    /** Identifier reported by `onTabChange`. Falls back to a string label. */
    id?: string;
    /** Tab label. `title` and `label` are interchangeable. */
    title?: React$1.ReactNode;
    /** Interchangeable with `title`. */
    label?: React$1.ReactNode;
    /** Rendered element, or a component taking `className`. */
    icon?: React$1.ReactNode | React$1.ComponentType<{
        className?: string;
    }>;
    /** Count or status shown after the label. */
    badge?: string | number;
    disabled?: boolean;
    /** Overrides the active comparison for this tab. */
    active?: boolean;
    /** `id` of the panel this tab controls, announced to screen readers. */
    panelId?: string;
}
interface TabBarProps {
    /** `items` and `tabs` are interchangeable. */
    items?: TabBarItem[];
    /** Interchangeable with `items`. */
    tabs?: TabBarItem[];
    /** Controlled active tab. Without it the bar tracks its own. */
    activeTab?: string;
    defaultActiveTab?: string;
    onTabChange?: (tabId: string) => void;
    /** `non-rounded` is the underline bar; `rounded` is the pill group. */
    variant?: "rounded" | "non-rounded";
    /** `neutral` is near-black text and underline; `primary` is the brand colour. */
    tone?: "primary" | "neutral";
    size?: "sm" | "default" | "lg";
    /** Sticks to the top of the scroll container, below `--nitx-top-inset`. */
    sticky?: boolean;
    /** Trailing element on the bar, opposite the tabs. */
    action?: React$1.ReactNode;
    /** Interchangeable with `action`. */
    rightElement?: React$1.ReactNode;
    /** Spreads the tabs across the full width. */
    fullWidth?: boolean;
    /** Names the tab list for screen readers. */
    ariaLabel?: string;
    className?: string;
}
/**
 * The tab bar every dashboard shares.
 *
 * The default `non-rounded` variant is the Assets tab bar: a full-width strip
 * with a hairline above and below, tabs that carry a 2px underline when
 * active, and a horizontally scrolling track with no visible scrollbar. The
 * `rounded` variant is the pill group used for in-page switches.
 *
 * Tabs are a real tab list: arrow keys move between them following the
 * reading direction, Home and End jump to the ends, and only the active tab
 * is in the tab order.
 *
 * It does not navigate. A tab that changes the route calls `router.push` from
 * the host's `onTabChange`, which keeps the library free of a router.
 */
declare function TabBar({ items, tabs, activeTab: controlledActiveTab, defaultActiveTab, onTabChange, variant, tone, size, sticky, fullWidth, action, rightElement, ariaLabel, className, }: TabBarProps): react_jsx_runtime.JSX.Element;
/** Name the dashboards' local copies used. Keeps a migration a one-line diff. */
declare const CustomTabbar: typeof TabBar;
type TabItem = TabBarItem;
type CustomTabbarProps = TabBarProps;

interface FloatingBarProps extends React$1.HTMLAttributes<HTMLDivElement> {
    /** Styles the bar itself; `className` styles the anchor around it. */
    barClassName?: string;
    children: React$1.ReactNode;
}
/**
 * Anchors a floating toolbar to the bottom of the viewport.
 *
 * `fixed`, not `absolute`: every dashboard scrolls its content inside its own
 * container, so an absolutely placed bar sits at the bottom of the content,
 * far below the fold, and is never seen. Because it is fixed it also stays put
 * through nested scrolling, resize and browser zoom.
 *
 * Two custom properties position it, both 0 when a host sets neither:
 *
 * - `--nitx-bottom-inset`: the host's own bottom chrome (a mobile nav bar, a
 *   player). The bar rides above it instead of hiding underneath.
 * - `--nitx-side-inset`: the width of a persistent sidebar, as a logical
 *   inset, so the bar centres on the content rather than the window. It flips
 *   with the layout, so Arabic needs no separate value.
 *
 * The anchor takes no pointer events, so the page underneath stays usable
 * everywhere the bar does not cover it.
 */
declare const FloatingBar: React$1.ForwardRefExoticComponent<FloatingBarProps & React$1.RefAttributes<HTMLDivElement>>;

interface SequenceDurationProps {
    /** Total length in seconds, as the API returns it on `total_duration`. */
    seconds: string | number | null | undefined;
    className?: string;
}
/**
 * The duration on a sequence card, in one treatment for every surface a
 * sequence card appears on.
 *
 * The clock sits immediately before the value, which is what gives a bare
 * number its meaning: the cards used to print `total_duration` on its own, so
 * a 45 second sequence read as "45" with nothing to say what that counted.
 *
 * `gap-1` and `inline-flex` keep the order logical, so Arabic mirrors with no
 * extra rules. The glyph and the short value are hidden from screen readers,
 * which read the spelled-out phrase instead.
 */
declare const SequenceDuration: React$1.FC<SequenceDurationProps>;

declare const sizeVariants: {
    default: string;
    sm: string;
    md: string;
    lg: string;
    xl: string;
    "2xl": string;
    full: string;
    auto: string;
};
type DrawerDialogSize = keyof typeof sizeVariants;
interface DrawerDialogProps {
    title?: React$1.ReactNode;
    accessibleTitle?: string;
    description?: React$1.ReactNode;
    children: React$1.ReactNode;
    className?: string;
    bodyClassName?: string;
    headerClassName?: string;
    overlayClassName?: string;
    /** Classes for the mobile drawer content. `className` only styles the desktop dialog. */
    drawerClassName?: string;
    size?: DrawerDialogSize;
    back?: () => void;
    backLabel?: string;
    onClose?: () => void;
    onOpenChange?: (open: boolean) => void;
    open?: boolean;
    hideClose?: boolean;
    dir?: "ltr" | "rtl";
}
declare function DrawerDialog({ title, accessibleTitle, description, children, className, bodyClassName, headerClassName, overlayClassName, drawerClassName, size, back, backLabel, onClose, onOpenChange, open, hideClose, dir, }: DrawerDialogProps): react_jsx_runtime.JSX.Element | null;

declare function cn(...inputs: ClassValue[]): string;
declare function cx(...args: ClassValue[]): string;

declare const setSharedApiClient: (client: any) => void;
declare const getSharedApiClient: () => any;

export { ALLOWED_ASSET_UPLOAD_FILE_TYPES, AccessDeniedPage, type AccessDeniedPageProps, AccountPreferencesModal, type AccountPreferencesModalProps, AdBlockerBadgeIcon, type AdBlockerDetectionReason, type AdBlockerDetectionResult, type AdBlockerDetectorOptions, AdBlockerInstructions, type AdBlockerInstructionsProps, AdBlockerNotice, type AdBlockerNoticeProps, AdBlockerPage, type AdBlockerPageProps, type AdBlockerProbeOutcome, type AdBlockerState, type AdBlockerStorageType, AddContentModal, type AddContentModalProps, type App, type AppInstance, type Asset, type AssetApp, type AssetCanvas, type AssetDocument, type AssetImage, type AssetImagesMap, type AssetLink, type AssetType, type AssetVideo, type AssetsApi, AssetsBrowser, type AssetsBrowserProps, type AssetsConfig, type AssetsDocumentPreviewConfig, type AssetsFeatureFlags, type AssetsNavigation, AssetsPath, AssetsProvider, type AssetsProviderProps, type AssetsSortBy, type AssetsTab, AssetsTabbar, type AssetsUploadConfig, AssetsUploadModal, type AssetsUploadModalProps, type AssetsViewType, Avatar, AvatarFallback, AvatarImage, BadGatewayPage, Button, type ButtonProps, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, type Channel, Checkbox, type Asset$1 as ContentAsset, type ContentBrowserApi, type Folder$1 as ContentFolder, type ContentItem, CustomTabbar, type CustomTabbarProps, DEFAULT_ASSET_IMAGES, DEFAULT_AVATAR_BASE_URL, type DeleteAccountPayload, Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogOverlay, DialogPortal, DialogTitle, DialogTrigger, Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerDialog, type DrawerDialogProps, type DrawerDialogSize, DrawerFooter, DrawerHeader, DrawerOverlay, DrawerPortal, DrawerTitle, DrawerTrigger, DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuPortal, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger, ErrorPage, type ErrorPageAction, type ErrorPageBaseProps, type ErrorPageProps, ErrorState, type ErrorStateProps, FloatingBar, type FloatingBarProps, type Folder, GatewayTimeoutPage, GlobalSearchProvider, type GlobalSearchProviderProps, Input, InvalidLinkPage, type InvalidLinkPageProps, type Invitation, Label, type Layout, type LinkDetail, LinkEditor, type LinkEditorProps, type LinkEditorTitleInfo, type LinkInput, type McpAppTabKey, type McpConnectedApp, type Member, type MemberRole, MembersAndNumbers, type MembersAndNumbersProps, MembersManager, type MembersManagerProps, DrawerDialog as Modal, DrawerDialog as ModalShell, NitxLogoWatermark, type NitxLogoWatermarkProps, NotFoundPage, type NotFoundPageProps, OfflinePage, type Path, ProductSwitcher, type ProxySpace, RAIL_CONTROL, RAIL_HOVER, type RetryPageProps, SPACE_RECENT_EVENT_NAME, SPACE_RECENT_STORAGE_PREFIX, type SearchGroup, type SearchHit, SearchIconTrigger, SearchResultIcon, SearchResultRow, SearchResultText, type SearchResults, type SearchShortcut, type SearchSource, type SearchSourceState, SearchTrigger, Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectScrollDownButton, SelectScrollUpButton, SelectSeparator, SelectTrigger, SelectValue, type Sequence, SequenceDuration, type SequenceDurationProps, ServerErrorPage, ServiceUnavailablePage, SessionExpiredPage, type SessionExpiredPageProps, type SettingsSectionKey, type SettingsSectionStatus, SidebarBrandToggle, type SidebarBrandToggleProps, SidebarCreditsCard, type SidebarCreditsCardProps, type SidebarDirection, type SidebarLinkComponent, type SidebarLinkProps, SidebarNav, type SidebarNavGroup, SidebarNavItem, type SidebarNavItem$1 as SidebarNavItemModel, type SidebarNavItemProps, type SidebarNavProps, SidebarShell, type SidebarShellProps, SidebarToggle, type SidebarToggleProps, Skeleton, SpaceAvatar, type SpaceAvatarProps, SpaceAvatarUpload, type SpaceAvatarUploadProps, SpaceBrowser, type SpaceBrowserProps, type SpaceFeature, SpaceSelector, type SpaceSelectorApi, type SpaceSelectorProps$1 as SpaceSelectorProps, SpaceSelectorProvider, Switch, TabBar, type TabBarItem, type TabBarProps, type TabId, type TabItem, TooManyRequestsPage, type TooManyRequestsPageProps, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, type UpdateBasicInfoPayload, UploadModal, type UploadModalProps, type UseAdBlockerOptions, UserAccount, type UserAccountProps, assertAuthCallbackUrl, assetCardIconButtonClass, assetKeys, buildAddAccountHref, buttonVariants, callUpdateBasicInfo, canManageSpace, cn, cookieDomain, createAssetUploader, createAssetsApi, createContentBrowserApi, createSpaceSelectorApi, cx, detectAdBlocker, dialogOverlayClassName, displayModeToTheme, getRecentSpacesMap, getRecentSpacesStorageKey, getSharedApiClient, getSpaceIdentifier, getSpaceImageUrl, getSpaceInitials, getSpaceTimestamp, isApplePlatform, isBrowserOffline, isSameSpace, isSearchShortcut, matchRank, modalOverlayClassName, normalizeSearchText, rankMatches, readLanguageCookie, readThemeCookie, recordSpaceUsage, removeSpaceRecent, resolveAvatarUrl, resolveSpaceRole, searchShortcut, setSharedApiClient, sortSpacesByLastUsed, splitDisplayName, testDomCosmeticFiltering, themeToDisplayMode, toMemberRole, useAdBlocker, useAssetsConfig, useAssetsQuery, useAssetsStore, useBulkDeleteFoldersMutation, useCreateFolderMutation, useDeleteAssetMutation, useDeleteFolderMutation, useGlobalSearch, useLazyLoading, useMoveAssetMutation, useMoveFolderMutation, useOptionalAssetsConfig, useOptionalSpaceSelector, useRenameAssetMutation, useRenameFolderMutation, useSearchEngine, useSpaceSelector, writeLanguageCookie, writeThemeCookie };
