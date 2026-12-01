import type { Meta, StoryObj } from "@storybook/react";
import UserAccount from "./account";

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
