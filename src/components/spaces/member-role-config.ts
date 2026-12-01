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
 * server allows. An unknown role keeps every control (the previous behaviour),
 * since the server still refuses what isn't allowed.
 */
export function canManageSpace(role: unknown): boolean {
  const memberRole = toMemberRole(role);
  return memberRole === undefined || memberRole === "owner";
}
