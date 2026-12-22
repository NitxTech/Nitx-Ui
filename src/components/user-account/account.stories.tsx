import type { Meta, StoryObj } from "@storybook/react";
import UserAccount from "./account";
import type { ProxySpace, SpaceSelectorApi } from "../space-selector/types";

const meta: Meta<typeof UserAccount> = {
  title: "Components/User Account",
  component: UserAccount,
  parameters: {
    layout: "centered",
    backgrounds: {
      default: "light",
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

const mockAccounts = [
  {
    id: "1",
    name: "Abdulaziz Al-Qahtani",
    email: "abdalazizqa@nitx.io",
    imageUrl:
      "https://images.unsplash.com/photo-1640960543409-dbe56ccc30e2?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NDB8fGF2YXRhcnxlbnwwfHwwfHx8MA%3D%3D",
    active: true,
  },
  {
    id: "2",
    name: "John Smith",
    email: "john.smith@example.com",
    imageUrl:
      "https://images.unsplash.com/photo-1640960543409-dbe56ccc30e2?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NDB8fGF2YXRhcnxlbnwwfHwwfHx8MA%3D%3D",
    active: false,
  },
];

const SPACE_OWNER_ID = "9f3c2a10-1111-4b4b-8c8c-000000000001";

const mockSpace: ProxySpace = {
  space_uuid: "space-1",
  proxyId: "space-1",
  name: "Marketing Team",
  role: "manager",
  owner_id: SPACE_OWNER_ID,
};

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const mockSpaceApi: SpaceSelectorApi = {
  createSpace: async (name) => ({ ...mockSpace, name }),
  deleteSpace: () => wait(300),
  renameSpace: () => wait(600),
  fetchMembers: async () => {
    await wait(400);
    return [
      { id: "1", name: "Abdulaziz Al-Qahtani", email: "abdalazizqa@nitx.io", role: "owner" },
      { id: "2", name: "John Smith", email: "john.smith@example.com", role: "manager" },
      { id: "3", name: "Sara Noor", email: "sara.noor@example.com", role: "viewer" },
    ];
  },
  fetchInvitations: async () => [
    { id: "i1", email: "new.person@example.com", role: "viewer", status: "pending", createdAt: "2026-12-01" },
  ],
  inviteMembers: () => wait(300),
  removeMember: () => wait(300),
  updateMemberRole: () => wait(300),
  revokeInvitation: () => wait(300),
  resendInvitation: () => wait(300),
  getInviteLink: async () => "https://my.nitx.io/invite/example",
  fetchStats: async () => ({ screens: 12, licenses: 20 }),
};

export const Expanded: Story = {
  args: {
    accounts: mockAccounts,
    isExpanded: true,
    auth_user: "0",
    authCallbackUrl: "https://signage.nitx.io",
  },
};

export const Collapsed: Story = {
  args: {
    accounts: mockAccounts,
    isExpanded: false,
    auth_user: "0",
    authCallbackUrl: "https://signage.nitx.io",
  },
};

export const SettingsDrawerOpen: Story = {
  args: {
    accounts: mockAccounts,
    isExpanded: true,
    auth_user: "0",
    authCallbackUrl: "https://signage.nitx.io",
    preferencesOpen: true,
    onDeleteAccount: async () => {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    },
  },
};

export const SettingsDrawerWithVerificationCode: Story = {
  args: {
    accounts: mockAccounts,
    isExpanded: true,
    auth_user: "0",
    authCallbackUrl: "https://signage.nitx.io",
    preferencesOpen: true,
    onRequestDeleteAccountCode: async () => {
      await new Promise((resolve) => setTimeout(resolve, 600));
    },
    onDeleteAccount: async () => {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    },
  },
};

export const SettingsWithConnectedMcp: Story = {
  args: {
    accounts: mockAccounts,
    isExpanded: true,
    auth_user: "0",
    authCallbackUrl: "https://signage.nitx.io",
    platform: "studio",
    preferencesOpen: true,
    accountPreferencesProps: {
      connectedMcpApps: [
        {
          id: "claude-1",
          name: "Claude",
          appType: "claude",
          scope: "Read only",
          lastUsed: "Last used 2 hours ago",
          status: "connected",
        },
      ],
      onDisconnectMcpApp: async () => {
        await new Promise((resolve) => setTimeout(resolve, 600));
      },
    },
  },
};

/**
 * Connect to MCP as Signage shows it: no MCP props, so the URL follows the
 * environment and the starter prompt fits Signage.
 */
/**
 * Connect to MCP as a dashboard with the Nitx Development Platform address
 * shows it: the prompt points the agent at the guide there, and Manual setup
 * opens the AI guides.
 */
export const SettingsWithMcpSignage: Story = {
  args: {
    accounts: mockAccounts,
    isExpanded: true,
    auth_user: "0",
    authCallbackUrl: "https://signage.nitx.io",
    platform: "signage",
    preferencesOpen: true,
    accountPreferencesProps: {
      ndpUrl: "https://ndp.example.test",
    },
  },
};

/** No Nitx Development Platform address: the prompt stands alone and Manual setup is hidden. */
export const SettingsWithMcpNoDeveloperPlatform: Story = {
  args: {
    accounts: mockAccounts,
    isExpanded: true,
    auth_user: "0",
    authCallbackUrl: "https://signage.nitx.io",
    platform: "signage",
    preferencesOpen: true,
  },
};

export const SettingsWithSpaceOwner: Story = {
  args: {
    accounts: mockAccounts,
    isExpanded: true,
    auth_user: "0",
    authCallbackUrl: "https://signage.nitx.io",
    platform: "studio",
    preferencesOpen: true,
    accountPreferencesProps: {
      spaceSettings: {
        activeSpace: mockSpace,
        api: mockSpaceApi,
        currentUserId: SPACE_OWNER_ID,
      },
    },
  },
};

export const SettingsWithSpaceReadOnly: Story = {
  args: {
    accounts: mockAccounts,
    isExpanded: true,
    auth_user: "0",
    authCallbackUrl: "https://signage.nitx.io",
    platform: "studio",
    preferencesOpen: true,
    accountPreferencesProps: {
      spaceSettings: {
        activeSpace: { ...mockSpace, role: "viewer" },
        api: mockSpaceApi,
        currentUserId: "9f3c2a10-2222-4b4b-8c8c-000000000002",
      },
    },
  },
};

export const SettingsWithSpaceAndMcpHidden: Story = {
  args: {
    accounts: mockAccounts,
    isExpanded: true,
    auth_user: "0",
    authCallbackUrl: "https://signage.nitx.io",
    platform: "signage",
    preferencesOpen: true,
    accountPreferencesProps: {
      showMcp: false,
      spaceSettings: {
        activeSpace: mockSpace,
        api: mockSpaceApi,
        currentUserId: SPACE_OWNER_ID,
      },
    },
  },
};
