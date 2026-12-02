"use client";

import { SpaceSelectorProvider } from "./context";
import { ProxySpace, SpaceSelectorApi } from "./types";
import BrowseSpaceModal from "./components/modals/BrowseSpaceModal";
import NewSpaceModal from "./components/modals/NewSpaceModal";
import MembersAndNumbersModal from "./components/modals/MembersAndNumbersModal";
import ManageMembersModal from "./components/modals/ManageMembersModal";
import DeleteConfirmationModal from "./components/modals/DeleteConfirmationModal";
import RenameSpaceModal from "./components/modals/RenameSpaceModal";
import SpaceBrowser, {SpaceBrowserProps } from "../spaces/SpaceBrowser";
import { SpaceSelectorContent } from "./components/SpaceSelectorContent";
import { SpaceBrowserClasses } from "../spaces/SpaceBrowser";
import MembersManager, { MembersManagerProps } from "../spaces/MembersManager";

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
  error?: string | null,
  onFail?: () => void,

  MembersManager?: MembersManagerProps;
  enableImageUpload?: boolean;
}


export const SpaceSelector = (props: SpaceSelectorProps) => {
  return (
    <SpaceSelectorProvider {...props}>

      {props?.showtype == "Browser" ? (
        <SpaceBrowser browserClassNames={props?.browserClassNames} isLoading={props?.isLoading ?? false} error={props.error} onFail={props.onFail} />
      ) : (
        <SpaceSelectorContent />
      )}

      <BrowseSpaceModal />
      <NewSpaceModal />
      <RenameSpaceModal />
      <MembersAndNumbersModal />
      <ManageMembersModal />
      <DeleteConfirmationModal />
    </SpaceSelectorProvider>
  );
};
