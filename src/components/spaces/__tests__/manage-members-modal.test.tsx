import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import ManageMembersModal from "../../space-selector/components/modals/ManageMembersModal";
import MembersTable from "../MembersAndNumbersParts/MembersTable";
import type { Member } from "../../space-selector/types";
import { setViewportWidth } from "../../../../vitest.setup";

const SPACE_ID = "space-1";

function renderInviteModal() {
  const inviteMembers = vi.fn().mockResolvedValue(undefined);
  const onClose = vi.fn();
  const user = userEvent.setup();
  render(
    <ManageMembersModal
      isOpen
      onClose={onClose}
      spaceId={SPACE_ID}
      api={{ inviteMembers }}
      onSuccess={() => {}}
    />,
  );
  return { inviteMembers, onClose, user };
}

// The role picker is the dialog's only button that opens a menu.
const roleTrigger = () => {
  const trigger = within(screen.getByRole("dialog"))
    .getAllByRole("button")
    .find((button) => button.getAttribute("aria-haspopup") === "menu");
  if (!trigger) throw new Error("role picker not found");
  return trigger;
};
const selectedRole = () => {
  const label = roleTrigger().textContent ?? "";
  return ["Viewer", "Editor", "Manager"].find((role) => label.includes(role));
};
/**
 * Whether a real browser would deliver clicks to the element. jsdom applies
 * no CSS inheritance, but Radix sets pointer-events inline: an open modal
 * dialog puts "none" on <body>, and anything portaled to <body> inherits it
 * unless it sets its own value. Guards against the role menu becoming
 * unclickable inside the dialog.
 */
function receivesPointerEvents(element: Element) {
  for (let node: Element | null = element; node; node = node.parentElement) {
    const value = (node as HTMLElement).style?.pointerEvents;
    if (value === "none") return false;
    if (value) return true;
  }
  return true;
}

const emailInput = () => screen.getByPlaceholderText("Search names or emails");
const sendButton = () => screen.getByRole("button", { name: "Send invite" });

describe.each([
  ["desktop dialog", 1280],
  ["mobile drawer", 390],
])("Invite Members role selection (%s)", (_label, width) => {
  it("picks Editor with the mouse and sends it with the invite", async () => {
    setViewportWidth(width);
    const { inviteMembers, user } = renderInviteModal();

    expect(selectedRole()).toBe("Viewer");
    // Screen readers hear the current role too.
    expect(roleTrigger().getAttribute("aria-label")).toBe("Select Role: Viewer");
    await user.click(roleTrigger());
    const menu = await screen.findByRole("menu");
    const editor = within(menu).getByRole("menuitem", { name: /Editor/ });
    expect(receivesPointerEvents(editor)).toBe(true);
    await user.click(editor);

    expect(screen.queryByRole("menu")).toBeNull();
    expect(selectedRole()).toBe("Editor");
    expect(roleTrigger().getAttribute("aria-label")).toBe("Select Role: Editor");

    await user.type(emailInput(), "new.person@example.com");
    await user.click(sendButton());

    await waitFor(() =>
      expect(inviteMembers).toHaveBeenCalledWith(SPACE_ID, ["new.person@example.com"], "editor"),
    );
  });

  it("picks Manager with the keyboard and sends it with the invite", async () => {
    setViewportWidth(width);
    const { inviteMembers, user } = renderInviteModal();

    roleTrigger().focus();
    await user.keyboard("{Enter}");
    const menu = await screen.findByRole("menu");
    const manager = within(menu).getByRole("menuitem", { name: /Manager/ });
    // Arrow down until Manager has focus, then choose it.
    for (let step = 0; step < 4 && document.activeElement !== manager; step += 1) {
      await user.keyboard("{ArrowDown}");
    }
    expect(document.activeElement).toBe(manager);
    await user.keyboard("{Enter}");

    expect(screen.queryByRole("menu")).toBeNull();
    expect(selectedRole()).toBe("Manager");

    await user.type(emailInput(), "lead@example.com");
    await user.click(sendButton());

    await waitFor(() =>
      expect(inviteMembers).toHaveBeenCalledWith(SPACE_ID, ["lead@example.com"], "manager"),
    );
  });

  it("closes only the role menu on Escape and keeps the typed emails", async () => {
    setViewportWidth(width);
    const { onClose, user } = renderInviteModal();

    await user.type(emailInput(), "keep.me@example.com{Enter}");
    expect(screen.getByText("keep.me@example.com")).toBeTruthy();

    await user.click(roleTrigger());
    await screen.findByRole("menu");
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("menu")).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText("keep.me@example.com")).toBeTruthy();
  });
});

describe("Invite Members drawer layering on phones", () => {
  it("puts the drawer content above its own overlay", async () => {
    setViewportWidth(390);
    renderInviteModal();

    const dialog = await screen.findByRole("dialog");
    expect(dialog.className).toContain("z-[10011]");
    const overlay = document.querySelector<HTMLElement>("[data-vaul-overlay]");
    expect(overlay?.className).toContain("z-[10010]");
  });
});

describe("Members table inline role menu", () => {
  it("stays non-modal, so the page keeps scrolling and stays reachable", async () => {
    const user = userEvent.setup();
    const members: Member[] = [
      { id: "m1", name: "Ada Viewer", email: "ada@example.com", role: "viewer" },
    ];
    render(
      <MembersTable
        items={members}
        memberCount={1}
        totalItems={1}
        showEmptyState={false}
        searchQuery=""
        inviteLabel="Invite members"
        emptyTitle=""
        emptyDescription=""
        currentPage={1}
        rowsPerPage={10}
        totalPages={1}
        onSearchQueryChange={() => {}}
        onPageChange={() => {}}
        onRowsPerPageChange={() => {}}
        onOpenInviteModal={() => {}}
        onRoleChange={() => {}}
        onCopyEmail={() => {}}
        onRemove={() => {}}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Select Role: Viewer" }));
    await screen.findByRole("menu");

    // A modal Radix menu would block the page: pointer-events none on body
    // and aria-hidden on everything outside the menu.
    expect(document.body.style.pointerEvents).not.toBe("none");
    expect(screen.getByPlaceholderText(/search/i).closest("[aria-hidden='true']")).toBeNull();
  });
});
