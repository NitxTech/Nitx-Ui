import { Loader2 } from "lucide-react";

import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Label } from "../../ui/label";
import { useNitxUiTranslation } from "../../../i18n/nitxuilib";
import SpaceAvatarUpload from "../../space-selector/components/SpaceAvatarUpload";
import SpaceAvatar from "../../space-selector/components/SpaceAvatar";

interface SettingsTabContentProps {
  title: string;
  spaceName: string;
  currentImageUrl?: string | null;
  enableImageUpload?: boolean;
  isSaving: boolean;
  onSpaceNameChange: (value: string) => void;
  onImageChange?: (file: File | null, previewUrl: string | null) => void;
  onSave: () => void;
  /** False for roles that can't rename the space: read-only, no Save. */
  canEdit?: boolean;
  /** Renders as a card that sizes to its content, for a panel that scrolls on its own. */
  embedded?: boolean;
  /** Whether there is anything to save. Left out, Save is always available. */
  isDirty?: boolean;
}

const SettingsTabContent = ({
  title,
  spaceName,
  currentImageUrl,
  enableImageUpload,
  isSaving,
  onSpaceNameChange,
  onImageChange,
  onSave,
  canEdit = true,
  embedded = false,
  isDirty = true,
}: SettingsTabContentProps) => {
  const { t } = useNitxUiTranslation();

  const fields = (
      <div className="flex flex-1 flex-col gap-4">
        <div className="flex flex-col sm:flex-row items-start gap-3 sm:gap-4">
          {enableImageUpload && canEdit ? (
            <SpaceAvatarUpload
              spaceName={spaceName}
              currentImageUrl={currentImageUrl}
              onImageChange={onImageChange || (() => {})}
              disabled={isSaving}
              size="lg"
            />
          ) : (
            <SpaceAvatar
              spaceName={spaceName}
              imageUrl={currentImageUrl}
              size="lg"
            />
          )}

          <div className={embedded ? "grid w-full flex-1 items-center gap-1.5" : "grid flex-1 items-center gap-1.5"}>
            <Label
              htmlFor="spaceName"
              className="text-sm font-medium text-neutral-700 dark:text-neutral-200"
            >
              {t("renameSpaceModal.spaceNameLabel")}
            </Label>
            <Input
              type="text"
              id="spaceName"
              placeholder={t("renameSpaceModal.spaceNamePlaceholder")}
              value={spaceName}
              onChange={(event) => onSpaceNameChange(event.target.value)}
              readOnly={!canEdit}
              aria-describedby={canEdit ? undefined : "space-settings-owner-only"}
              className="bg-neutral-50 dark:bg-card dark:text-neutral-50"
            />
            {canEdit ? null : (
              <p
                id="space-settings-owner-only"
                className="text-sm text-neutral-500 dark:text-neutral-400"
              >
                {t("membersAndNumbers.settingsOwnerOnly")}
              </p>
            )}
          </div>
        </div>

        {canEdit ? (
          <div className="pt-4">
            <Button
              onClick={onSave}
              disabled={isSaving || !isDirty || !spaceName.trim()}
              className="bg-primary h-11 hover:bg-primary dark:hover:bg-primary/90 text-white min-w-[120px]"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                t("renameSpaceModal.saveChanges")
              )}
            </Button>
          </div>
        ) : null}
      </div>
  );

  if (embedded) {
    return (
      <section
        aria-label={title}
        className="flex flex-col p-4 sm:p-5 bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800/90 rounded-[16px] sm:rounded-[20px] corner-squircle"
      >
        {fields}
      </section>
    );
  }

  return (
    <div className="flex-1 h-full min-h-0 flex flex-col gap-6 p-4 sm:p-8 overflow-y-auto pb-20">
      <h2 className="text-xl font-semibold capitalize mt-4">{title}</h2>

      {fields}
    </div>
  );
};

export default SettingsTabContent;
