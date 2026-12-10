import {
  EyeIcon,
  PencilEdit01Icon,
  Shield01Icon,
  User02Icon,
} from "@hugeicons/core-free-icons";

import type { MemberRole } from "../space-selector/types";

type RoleLabelKey<Role extends MemberRole> = `roles.${Role}`;
type RoleDescriptionKey<Role extends MemberRole> =
  `membersManager.roles.${Role}.description`;
type RoleShortDescriptionKey<Role extends MemberRole> =
  `membersManager.roles.${Role}.shortDescription`;

export interface MemberRoleDefinition<Role extends MemberRole = MemberRole> {
  value: Role;
  labelKey: RoleLabelKey<Role>;
  descriptionKey: RoleDescriptionKey<Role>;
  shortDescriptionKey: RoleShortDescriptionKey<Role>;
  triggerIcon: typeof User02Icon;
  menuIcon: typeof User02Icon;
}

export const MEMBER_ROLE_DEFINITIONS: Record<MemberRole, MemberRoleDefinition> = {
  viewer: {
    value: "viewer",
    labelKey: "roles.viewer",
    descriptionKey: "membersManager.roles.viewer.description",
    shortDescriptionKey: "membersManager.roles.viewer.shortDescription",
    triggerIcon: User02Icon,
    menuIcon: EyeIcon,
  },
  editor: {
    value: "editor",
    labelKey: "roles.editor",
    descriptionKey: "membersManager.roles.editor.description",
    shortDescriptionKey: "membersManager.roles.editor.shortDescription",
    triggerIcon: PencilEdit01Icon,
    menuIcon: PencilEdit01Icon,
  },
  manager: {
    value: "manager",
    labelKey: "roles.manager",
    descriptionKey: "membersManager.roles.manager.description",
    shortDescriptionKey: "membersManager.roles.manager.shortDescription",
    triggerIcon: Shield01Icon,
    menuIcon: Shield01Icon,
  },
  owner: {
    value: "owner",
    labelKey: "roles.owner",
    descriptionKey: "membersManager.roles.owner.description",
    shortDescriptionKey: "membersManager.roles.owner.shortDescription",
    triggerIcon: Shield01Icon,
    menuIcon: Shield01Icon,
  },
};

export const DEFAULT_MEMBER_ROLE_OPTIONS = [
  "viewer",
  "editor",
  "manager",
] as const satisfies MemberRole[];

export const getMemberRoleDefinition = (role: MemberRole) =>
  MEMBER_ROLE_DEFINITIONS[role];

export const getMemberRoleDefinitions = (
  roles: readonly MemberRole[] = DEFAULT_MEMBER_ROLE_OPTIONS,
) => roles.map((role) => getMemberRoleDefinition(role));

const MEMBER_ROLES: readonly MemberRole[] = ["owner", "manager", "editor", "viewer"];

/** The member role a value names ("Owner", " owner "...), or undefined when it isn't one. */
export function toMemberRole(value: unknown): MemberRole | undefined {
  if (typeof value !== "string") return undefined;
  const role = value.trim().toLowerCase();
  return (MEMBER_ROLES as readonly string[]).includes(role) ? (role as MemberRole) : undefined;
}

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
export function canManageSpace(role: unknown): boolean {
  if (role === undefined) return true;
  return toMemberRole(role) === "owner";
}

const sameId = (a: unknown, b: unknown): boolean =>
  typeof a === "string" &&
  typeof b === "string" &&
  a.trim() !== "" &&
  a.trim().toLowerCase() === b.trim().toLowerCase();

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
export function resolveSpaceRole({
  role,
  ownerId,
  userId,
}: {
  role?: unknown;
  ownerId?: unknown;
  userId?: unknown;
}): MemberRole | null | undefined {
  if (typeof userId !== "string" || userId.trim() === "") return undefined;
  if (sameId(ownerId, userId)) return "owner";

  const memberRole = toMemberRole(role);
  if (!memberRole) return null;
  // A role of "owner" without a matching owner_id can't be trusted either way.
  if (memberRole === "owner") return typeof ownerId === "string" && ownerId.trim() ? null : "owner";
  return memberRole;
}

/**
 * The members of a space with its owner shown as Owner.
 *
 * The owner is the member whose id is the space's `owner_id`. The stored role
 * doesn't say it: Create space gives its creator the role "manager". Without an
 * `ownerId` the members are returned as they are.
 */
export function withSpaceOwner<Member extends { id: string; role: MemberRole }>(
  members: Member[],
  ownerId: unknown,
): Member[] {
  if (typeof ownerId !== "string" || ownerId.trim() === "") return members;
  return members.map((member) =>
    sameId(member.id, ownerId) && member.role !== "owner"
      ? { ...member, role: "owner" as const }
      : member,
  );
}
