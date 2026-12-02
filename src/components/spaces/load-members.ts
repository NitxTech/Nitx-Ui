import type { Invitation, Member, SpaceSelectorApi } from "../space-selector/types";

type MembersApi = Pick<SpaceSelectorApi, "fetchMembers" | "fetchInvitations">;

/**
 * A space's members and pending invitations for MembersAndNumbers.
 *
 * Every member can read the member list, but only the owner can read
 * invitations; the server refuses anyone else. So:
 * - when the user can't manage the space, invitations aren't requested;
 * - when the invitations request fails anyway, the members still load and
 *   the invitations are empty.
 * A failed members request still rejects.
 */
export async function loadMembersAndInvitations(
  api: MembersApi,
  spaceId: string,
  { canManage }: { canManage: boolean },
): Promise<{ members: Member[]; invitations: Invitation[] }> {
  const invitationsRequest: Promise<Invitation[]> = canManage
    ? api.fetchInvitations(spaceId).catch((error: unknown) => {
        console.error("Failed to fetch invitations", error);
        return [];
      })
    : Promise.resolve([]);

  const [members, invitations] = await Promise.all([
    api.fetchMembers(spaceId),
    invitationsRequest,
  ]);

  return { members: members || [], invitations: invitations || [] };
}

/**
 * Hands out a number per load and says whether a load is still the latest, so
 * a slower, older load can't overwrite a newer one. MembersAndNumbers reloads
 * when the user's role becomes known, and a read-only load has no invitations.
 */
export function createLatestLoad() {
  let latest = 0;
  return {
    start: () => ++latest,
    isLatest: (load: number) => load === latest,
  };
}
