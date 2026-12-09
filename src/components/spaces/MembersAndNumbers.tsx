"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Key01Icon, Tv01Icon } from "@hugeicons/core-free-icons";
import { toast } from "sonner";

import type {
  Invitation,
  Member,
  MemberRole,
  SpaceSelectorApi,
} from "../space-selector/types";
import ManageMembersModal from "../space-selector/components/modals/ManageMembersModal";

import {
  CancelInvitationDialog,
  InvitationsTable,
  MembersAndNumbersLayout,
  MembersLoadingState,
  MembersTable,
  MembersTabContent,
  RemoveMemberDialog,
  SettingsTabContent,
  StatsCards,
  type MembersAndNumbersTab,
  type StatCardProps,
} from "./MembersAndNumbersParts";
import { useNitxUiTranslation } from "../../i18n/nitxuilib";
import { describeActionError, isPermissionDenied } from "../../lib/api-errors";
import { canManageSpace, withSpaceOwner } from "./member-role-config";
import { createLatestLoad, loadMembersAndInvitations } from "./load-members";
import ErrorState from "../ui/error-state";

export interface MembersAndNumbersProps {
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

const MembersAndNumbers = ({
  spaceId,
  spaceName,
  spaceImage,
  enableImageUpload,
  api,
  isOpen = true,
  onRefreshSpaces,
  onSpaceNameChange,
  onSpaceImageChange,
  currentUserRole,
  ownerId,
  layout = "tabs",
}: MembersAndNumbersProps) => {
  const { t } = useNitxUiTranslation();
  const canManage = canManageSpace(currentUserRole);

  const [activeTab, setActiveTab] = useState<MembersAndNumbersTab>("members");
  const [licenseCount, setLicenseCount] = useState(0);
  const [screensCount, setScreensCount] = useState(0);
  const [loadedMembers, setMembers] = useState<Member[]>([]);
  const members = useMemo(
    () => withSpaceOwner(loadedMembers, ownerId),
    [loadedMembers, ownerId],
  );
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(false);
  // "No members yet" only after the members request succeeds; an error with
  // Try again when it fails.
  const [membersStatus, setMembersStatus] = useState<"pending" | "ready" | "failed">("pending");
  const [searchQuery, setSearchQuery] = useState("");
  const [memberToRemove, setMemberToRemove] = useState<Member | null>(null);
  const [invitationToCancel, setInvitationToCancel] = useState<Invitation | null>(
    null,
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [invitesCurrentPage, setInvitesCurrentPage] = useState(1);
  const [invitesRowsPerPage, setInvitesRowsPerPage] = useState(5);
  const [settingsSpaceName, setSettingsSpaceName] = useState("");
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [settingsSpaceImage, setSettingsSpaceImage] = useState<string | null>(
    spaceImage || null
  );
  const [imageRemoved, setImageRemoved] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);

  useEffect(() => {
    if (spaceName) {
      setSettingsSpaceName(spaceName);
    }
  }, [spaceName]);

  useEffect(() => {
    setSettingsSpaceImage(spaceImage || null);
    setSelectedImageFile(null);
    setImageRemoved(false);
  }, [spaceImage]);

  useEffect(() => {
    return () => {
      if (settingsSpaceImage && settingsSpaceImage.startsWith("blob:")) {
        URL.revokeObjectURL(settingsSpaceImage);
      }
    };
  }, [settingsSpaceImage]);

  const membersHeadingId = useId();
  const latestLoad = useRef(createLatestLoad()).current;

  const fetchData = async () => {
    if (!spaceId || !api) return;

    const load = latestLoad.start();
    setLoading(true);
    try {
      const { members: membersData, invitations: invitationsData } =
        await loadMembersAndInvitations(api, spaceId, { canManage });
      // A newer load (for example once the user's role is known) wins.
      if (!latestLoad.isLatest(load)) return;

      setMembers(membersData);
      setInvitations(invitationsData);
      setMembersStatus("ready");

      if (api.fetchStats) {
        const stats = await api.fetchStats();
        if (!latestLoad.isLatest(load)) return;
        setScreensCount(stats.screens);
        setLicenseCount(stats.licenses);
      }
    } catch (error) {
      if (latestLoad.isLatest(load)) {
        console.error("Failed to fetch data", error);
        setMembersStatus("failed");
      }
    } finally {
      if (latestLoad.isLatest(load)) setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && spaceId) {
      fetchData();
    }
  }, [api, isOpen, spaceId, canManage]);

  if (!isOpen || !spaceId || !api) return null;

  const filteredMembers = members.filter(
    (member) =>
      member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.email.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const totalPages = Math.ceil(filteredMembers.length / rowsPerPage);
  const paginatedMembers = filteredMembers.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );

  const totalInvitePages = Math.ceil(invitations.length / invitesRowsPerPage);
  const paginatedInvitations = invitations.slice(
    (invitesCurrentPage - 1) * invitesRowsPerPage,
    invitesCurrentPage * invitesRowsPerPage,
  );

  const handleImageChange = (file: File | null, previewUrl: string | null) => {
    if (settingsSpaceImage && settingsSpaceImage.startsWith("blob:") && settingsSpaceImage !== previewUrl) {
      URL.revokeObjectURL(settingsSpaceImage);
    }
    setSelectedImageFile(file);
    setSettingsSpaceImage(previewUrl);
    setImageRemoved(file === null && previewUrl === null);
  };

  const handleUpdateSpace = async () => {
    const nextSpaceName = settingsSpaceName.trim();
    if (!spaceId || !nextSpaceName || !api) return;

    setSavingSettings(true);
    try {
      const imageParam = enableImageUpload
        ? selectedImageFile
          ? selectedImageFile
          : imageRemoved
          ? null
          : undefined
        : undefined;

      await api.renameSpace(spaceId, nextSpaceName, imageParam);
      await onRefreshSpaces?.();
      onSpaceNameChange?.(nextSpaceName);
      setSettingsSpaceName(nextSpaceName);

      if (enableImageUpload) {
        if (settingsSpaceImage && !settingsSpaceImage.startsWith("blob:")) {
          onSpaceImageChange?.(settingsSpaceImage);
        } else if (imageRemoved) {
          onSpaceImageChange?.(undefined);
        }
      }

      if (settingsSpaceImage && settingsSpaceImage.startsWith("blob:")) {
        URL.revokeObjectURL(settingsSpaceImage);
      }
      setSelectedImageFile(null);
      setImageRemoved(false);

      toast.success(t("membersAndNumbers.toasts.spaceNameUpdated"));
    } catch (error: any) {
      const renameErrorMessage = isPermissionDenied(error)
        ? t("permissionErrors.action")
        : error?.response?.data?.errors?.name?.[0] ??
          error?.response?.data?.message ??
          t("membersAndNumbers.toasts.failedToUpdateSpaceName");

      toast.error(renameErrorMessage);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleRolesUpdate = async (memberId: string, newRole: MemberRole) => {
    try {
      const member = members.find((entry) => entry.id === memberId);
      // The owner's role is locked.
      if (!member || member.role === "owner") return;

      setMembers((prev) =>
        prev.map((entry) =>
          entry.id === memberId ? { ...entry, role: newRole } : entry,
        ),
      );

      await api.updateMemberRole(spaceId, memberId, newRole, member.email);
      toast.success(t("manageMembersModal.role_success"));
    } catch (error) {
      toast.error(
        describeActionError(error, t("manageMembersModal.error"), t("permissionErrors.action")),
      );
      fetchData();
    }
  };

  const confirmCancelInvitation = async () => {
    if (!invitationToCancel) return;

    try {
      setInvitations((prev) =>
        prev.filter((invite) => invite.id !== invitationToCancel.id),
      );
      await api.revokeInvitation(spaceId, invitationToCancel.id);
      toast.success(t("membersAndNumbers.toasts.invitationCancelled"));
      setInvitationToCancel(null);
    } catch (error) {
      toast.error(
        describeActionError(
          error,
          t("membersAndNumbers.toasts.failedToCancelInvitation"),
          t("permissionErrors.action"),
        ),
      );
      fetchData();
    }
  };

  const handleCopyEmail = (email: string) => {
    navigator.clipboard.writeText(email);
    toast.success(t("membersAndNumbers.toasts.emailCopied"));
  };

  const confirmRemoveMember = async () => {
    if (!memberToRemove) return;

    try {
      setMembers((prev) => prev.filter((member) => member.id !== memberToRemove.id));
      await api.removeMember(spaceId, memberToRemove.id);
      toast.success(t("manageMembersModal.removed"));
      setMemberToRemove(null);
    } catch (error) {
      toast.error(
        describeActionError(error, t("manageMembersModal.error_remove"), t("permissionErrors.action")),
      );
      fetchData();
    }
  };

  const handleResendInvitation = async (id: string) => {
    try {
      await api.resendInvitation(spaceId, id);
      toast.success(t("membersAndNumbers.toasts.invitationResent"));
    } catch (error) {
      toast.error(
        describeActionError(
          error,
          t("membersAndNumbers.toasts.failedToResendInvitation"),
          t("permissionErrors.action"),
        ),
      );
    }
  };

  const handleCopyInviteLink = async (invite: Invitation) => {
    try {
      const link = await api.getInviteLink(spaceId, invite.id);
      if (!link) {
        toast.error(t("membersAndNumbers.toasts.failedToGetInviteLink"));
        return;
      }

      await navigator.clipboard.writeText(link);
      toast.success(t("membersAndNumbers.toasts.inviteLinkCopied"));
    } catch (error) {
      console.error(error);
      toast.error(
        describeActionError(
          error,
          t("membersAndNumbers.toasts.failedToGetInviteLink"),
          t("permissionErrors.action"),
        ),
      );
    }
  };

  const stats: StatCardProps[] = [
    {
      label: t("membersAndNumbers.stats.totalScreens"),
      value: screensCount,
      icon: <HugeiconsIcon icon={Tv01Icon} className="w-5 h-5" />,
    },
    {
      label: t("membersAndNumbers.stats.totalLicenses"),
      value: licenseCount,
      icon: <HugeiconsIcon icon={Key01Icon} className="w-5 h-5" />,
    },
    {
      label: t("membersAndNumbers.stats.totalActiveLicenses"),
      value: null,
      icon: <HugeiconsIcon icon={Key01Icon} className="w-5 h-5" />,
    },
    {
      label: t("membersAndNumbers.stats.unusedLicenses"),
      value: null,
      icon: <HugeiconsIcon icon={Key01Icon} className="w-5 h-5" />,
    },
  ];

  const pendingInvitesContent =
    invitations.length > 0 ? (
      <InvitationsTable
        items={paginatedInvitations}
        totalItems={invitations.length}
        currentPage={invitesCurrentPage}
        rowsPerPage={invitesRowsPerPage}
        totalPages={totalInvitePages}
        onPageChange={setInvitesCurrentPage}
        onRowsPerPageChange={(nextRowsPerPage) => {
          setInvitesRowsPerPage(nextRowsPerPage);
          setInvitesCurrentPage(1);
        }}
        onResend={handleResendInvitation}
        onCopyEmail={handleCopyEmail}
        onCopyInviteLink={handleCopyInviteLink}
        onRevoke={setInvitationToCancel}
        canManage={canManage}
      />
    ) : null;

  const membersContent = membersStatus === "failed" ? (
    <ErrorState
      message={t("membersAndNumbers.loadMembersFailed")}
      onRetry={fetchData}
    />
  ) : (
    <MembersTable
      items={paginatedMembers}
      memberCount={members.length}
      totalItems={filteredMembers.length}
      showEmptyState={members.length === 0 && invitations.length === 0}
      searchQuery={searchQuery}
      inviteLabel={t("manageMembersModal.invite")}
      emptyTitle={t("manageMembersModal.noMembersYet")}
      emptyDescription={t("manageMembersModal.inviteTeammatesDescription")}
      currentPage={currentPage}
      rowsPerPage={rowsPerPage}
      totalPages={totalPages}
      onSearchQueryChange={setSearchQuery}
      onPageChange={setCurrentPage}
      onRowsPerPageChange={(nextRowsPerPage) => {
        setRowsPerPage(nextRowsPerPage);
        setCurrentPage(1);
      }}
      onOpenInviteModal={() => setShowInviteModal(true)}
      onRoleChange={handleRolesUpdate}
      onCopyEmail={handleCopyEmail}
      onRemove={setMemberToRemove}
      canManage={canManage}
    />
  );

  const isEmbedded = layout === "embedded";
  const hasSettingsChanges =
    settingsSpaceName.trim() !== (spaceName ?? "").trim() ||
    selectedImageFile !== null ||
    imageRemoved;

  const settingsContent = (
    <SettingsTabContent
      title={t("manageMembersModal.settings")}
      spaceName={settingsSpaceName}
      currentImageUrl={settingsSpaceImage}
      enableImageUpload={enableImageUpload}
      isSaving={savingSettings}
      onSpaceNameChange={setSettingsSpaceName}
      onImageChange={handleImageChange}
      onSave={handleUpdateSpace}
      canEdit={canManage}
      embedded={isEmbedded}
      isDirty={isEmbedded ? hasSettingsChanges : undefined}
    />
  );

  return (
    <>
      {isEmbedded ? (
        <div className="flex flex-col gap-5 w-full">
          {settingsContent}

          <section
            aria-labelledby={membersHeadingId}
            className="flex flex-col gap-4"
          >
            <h3
              id={membersHeadingId}
              className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
            >
              {t("manageMembersModal.title")}
            </h3>

            <StatsCards items={stats} className="lg:grid-cols-2 mb-0" />

            {loading || membersStatus === "pending" ? (
              <MembersLoadingState />
            ) : (
              <>
                {membersStatus === "failed" ? null : pendingInvitesContent}
                {membersContent}
              </>
            )}
          </section>
        </div>
      ) : (
      <div className="h-full min-h-0 overflow-hidden">
        <MembersAndNumbersLayout
          activeTab={activeTab}
          onTabChange={setActiveTab}
          spaceName={spaceName}
          membersLabel={t("manageMembersModal.title")}
          settingsLabel={t("manageMembersModal.settings")}
          membersContent={
            <MembersTabContent
              title={t("manageMembersModal.title")}
              stats={stats}
              loading={loading || membersStatus === "pending"}
              pendingInvitesContent={membersStatus === "failed" ? null : pendingInvitesContent}
              membersContent={membersContent}
            />
          }
          settingsContent={settingsContent}
        />
      </div>
      )}

      <RemoveMemberDialog
        member={memberToRemove}
        onOpenChange={(open) => {
          if (!open) {
            setMemberToRemove(null);
          }
        }}
        onConfirm={confirmRemoveMember}
      />

      <CancelInvitationDialog
        invitation={invitationToCancel}
        onOpenChange={(open) => {
          if (!open) {
            setInvitationToCancel(null);
          }
        }}
        onConfirm={confirmCancelInvitation}
      />

      <ManageMembersModal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        spaceId={spaceId}
        api={api}
        onSuccess={fetchData}
      />
    </>
  );
};

export default MembersAndNumbers;
