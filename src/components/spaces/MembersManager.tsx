import React, { useEffect, useMemo, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
    Tick02Icon,
    UserAdd01Icon,
} from "@hugeicons/core-free-icons";
import { Label } from "../ui/label";
import { MemberRole, SpaceSelectorApi } from "../space-selector/types";
import { Loader2, X } from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import { Button } from "../ui/button";
import { toast } from "sonner";

import { useOptionalSpaceSelector } from "../space-selector/context";
import { useNitxUiTranslation } from "../../i18n/nitxuilib";
import MemberRoleSelect from "./MemberRoleSelect";
import { getServerErrorMessage, isPermissionDenied } from "../../lib/api-errors";

export interface MembersManagerProps {
    /** The space to invite members into */
    spaceId: string;
    /**
     * API implementation provided by the library consumer. When it can fetch
     * members, the form flags emails that already belong to the space.
     */
    api?: Pick<SpaceSelectorApi, "inviteMembers"> &
        Partial<Pick<SpaceSelectorApi, "fetchMembers">>;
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

const MembersManager = ({
    spaceId,
    api: apiProp,
    initialEmail,
    initialRole,
    existingMemberEmails,
    onSuccess,
    onCancel,
}: MembersManagerProps) => {
    const { t } = useNitxUiTranslation();
    const spaceSelector = useOptionalSpaceSelector();
    const api = apiProp ?? spaceSelector?.api;

    const [email, setEmail] = useState("");
    const [pendingEmails, setPendingEmails] = useState<
        { id: string; email: string }[]
    >([]);
    const [pendingRole, setPendingRole] = useState<MemberRole>(
        initialRole ?? "viewer"
    );
    const [isLoading, setIsLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [emailError, setEmailError] = useState<string | null>(null);
    const [fetchedMemberEmails, setFetchedMemberEmails] = useState<string[]>([]);

    // People already in the space can't be invited again; their role is
    // changed from the Members list instead.
    const fetchMembers = api?.fetchMembers;
    useEffect(() => {
        if (existingMemberEmails || !spaceId || !fetchMembers) return;
        let cancelled = false;
        fetchMembers(spaceId)
            .then((members) => {
                if (!cancelled) {
                    setFetchedMemberEmails((members ?? []).map((member) => member.email));
                }
            })
            .catch(() => {
                // The server still checks on submit; nothing to show here.
            });
        return () => {
            cancelled = true;
        };
    }, [existingMemberEmails, fetchMembers, spaceId]);

    const memberEmails = useMemo(
        () =>
            new Set(
                (existingMemberEmails ?? fetchedMemberEmails).map((memberEmail) =>
                    memberEmail.trim().toLowerCase(),
                ),
            ),
        [existingMemberEmails, fetchedMemberEmails],
    );
    const isExistingMember = (candidate: string) =>
        memberEmails.has(candidate.trim().toLowerCase());

    // Sync pre-fill values whenever they change from the outside
    useEffect(() => {
        if (initialEmail) {
            setEmail(initialEmail);
            setPendingEmails([{ id: uuidv4(), email: initialEmail }]);
        }
        if (initialRole) {
            setPendingRole(initialRole);
        }
    }, [initialEmail, initialRole]);

    if (!spaceId || !api?.inviteMembers) return null;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    const addEmailToList = (emailToAdd: string) => {
        const cleanEmail = emailToAdd.trim().replace(/,$/, "");
        if (cleanEmail && emailRegex.test(cleanEmail) && isExistingMember(cleanEmail)) {
            setEmailError(t("membersManager.alreadyMember", { email: cleanEmail }));
            return false;
        }
        if (cleanEmail && emailRegex.test(cleanEmail)) {
            setEmailError(null);
            setPendingEmails((prev) => {
                if (prev.some((p) => p.email === cleanEmail)) return prev;
                return [...prev, { id: uuidv4(), email: cleanEmail }];
            });
            setEmail("");
            return true;
        }
        return false;
    };

    const handleEmailKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (
            (e.key === "Enter" || e.key === "Tab" || e.key === ",") &&
            email.trim()
        ) {
            e.preventDefault();
            addEmailToList(email);
        }
    };

    const handleEmailBlur = () => {
        addEmailToList(email);
    };

    const removeEmail = (idToRemove: string) => {
        setPendingEmails((prev) => prev.filter((item) => item.id !== idToRemove));
    };

    const handleFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (email.trim()) {
            addEmailToList(email);
        }

        const currentEmailValue = email.trim();
        let emailsToSubmit = pendingEmails.map((p) => p.email);

        if (
            currentEmailValue &&
            emailRegex.test(currentEmailValue) &&
            !emailsToSubmit.includes(currentEmailValue)
        ) {
            emailsToSubmit.push(currentEmailValue);
        }

        // Members may have loaded after an email was added.
        const alreadyMember = emailsToSubmit.find(isExistingMember);
        if (alreadyMember) {
            setEmailError(t("membersManager.alreadyMember", { email: alreadyMember }));
            setPendingEmails((prev) => prev.filter((item) => !isExistingMember(item.email)));
            return;
        }

        if (emailsToSubmit.length === 0) return;

        setIsLoading(true);
        try {
            await api.inviteMembers(spaceId, emailsToSubmit, pendingRole);
            setIsSuccess(true);
            onSuccess?.();
        } catch (error: unknown) {
            console.error("INVITATION_ERROR:", error);
            toast.error(
                isPermissionDenied(error)
                    ? t("permissionErrors.action")
                    : getServerErrorMessage(error) ?? t("manageMembersModal.wrong"),
            );
        } finally {
            setIsLoading(false);
        }
    };

    const handleReset = () => {
        setPendingEmails([]);
        setEmail("");
        setPendingRole(initialRole ?? "viewer");
        setIsSuccess(false);
        setEmailError(null);
    };

    if (isSuccess) {
        return (
            <div className="flex flex-col items-center justify-center py-6 gap-4 text-center">
                <div className="w-12 h-12 bg-primary dark:text-zinc-800 rounded-full flex items-center justify-center text-white mb-2 shadow-sm animate-in zoom-in-50 duration-300">
                    <HugeiconsIcon icon={Tick02Icon} className="w-6 h-6" />
                </div>
                <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-50">
                    {t("membersManager.successTitle")}
                </h2>
                <p className="text-sm text-neutral-500 max-w-[250px] dark:text-neutral-400">
                    {t("membersManager.successDescription")}
                </p>

                <Button
                    variant="default"
                    className="bg-primary dark:text-zinc-800 hover:bg-primary dark:text-zinc-800/90 text-white min-w-[200px] mt-6 rounded-lg h-11  dark:hover:bg-primary dark:text-zinc-800/90 dark:text-zinc-800"
                    onClick={handleReset}
                >
                    {t("membersManager.done")}
                </Button>
            </div>
        );
    }

    const isInputValidEmail = email.trim() && emailRegex.test(email.trim());
    const isButtonDisabled =
        isLoading || (pendingEmails.length === 0 && !isInputValidEmail);

    return (
        <div className="w-full flex flex-col">
            {/* Header */}
            <div className="flex flex-col items-center gap-3 p-6">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary dark:bg-secondary">
                    <HugeiconsIcon icon={UserAdd01Icon} className="h-8 w-8 text-primary !dark:text-white" />
                </div>

                <h2 className="text-2xl font-medium text-neutral-900 dark:text-neutral-50">
                    {t("membersManager.title")}
                </h2>
                <p className="text-center text-sm text-neutral-600 max-w-sm leading-relaxed dark:text-neutral-400">
                    {t("membersManager.description")}
                </p>
            </div>

            <form
                onSubmit={handleFormSubmit}
                className="flex flex-col gap-6 p-6"
            >
                {/* Email Input */}
                <div className="flex flex-wrap items-center gap-2 min-h-[50px] p-2.5 border border-neutral-200 rounded-xl focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary transition-all bg-neutral-50 sticky top-0 dark:border-neutral-700 dark:bg-neutral-900">
                    {pendingEmails.map((item) => (
                        <div
                            key={item.id}
                            className="bg-primary dark:text-zinc-800 text-white text-sm pl-3 pr-1 py-1 rounded-full flex items-center gap-1 animate-in fade-in zoom-in-95 duration-200  dark:hover:bg-primary dark:text-zinc-800/90 dark:text-zinc-800"
                        >
                            <span>{item.email}</span>
                            <button
                                type="button"
                                onClick={() => removeEmail(item.id)}
                                className="p-1 hover:bg-white/20 rounded-full transition-colors"
                            >
                                <X className="w-3 h-3" />
                            </button>
                        </div>
                    ))}

                    <input
                        value={email}
                        onChange={(e) => {
                            setEmail(e.target.value);
                            setEmailError(null);
                        }}
                        onKeyDown={handleEmailKeyDown}
                        onBlur={handleEmailBlur}
                        placeholder={
                            pendingEmails.length === 0
                                ? t("membersManager.emailPlaceholder")
                                : ""
                        }
                        aria-invalid={emailError ? true : undefined}
                        aria-describedby={emailError ? "members-manager-email-error" : undefined}
                        className="flex-1 border-0 focus:ring-0 outline-none text-sm min-w-[150px] bg-transparent placeholder:text-neutral-400 h-8 dark:text-neutral-50 dark:placeholder:text-neutral-500"
                    />
                </div>
                {emailError ? (
                    <p
                        id="members-manager-email-error"
                        role="alert"
                        className="-mt-4 text-sm text-red-600 dark:text-red-400"
                    >
                        {emailError}
                    </p>
                ) : null}

                {/* Role Selection */}
                <div className="flex flex-col gap-2">
                    <Label className="text-sm font-medium text-neutral-600 dark:text-neutral-300">
                        {t("membersManager.selectRole")}
                    </Label>
                    <MemberRoleSelect
                        value={pendingRole}
                        onValueChange={setPendingRole}
                        variant="detailed"
                    />
                </div>

                {/* Footer Buttons */}
                <div className="flex flex-col gap-3 mt-4">
                    <Button
                        type="submit"
                        disabled={isButtonDisabled}
                        className="w-full h-12 bg-primary dark:text-zinc-800 hover:bg-primary dark:text-zinc-800/90 text-white font-semibold text-base rounded-xl transition-all shadow-sm shadow-primary/20 disabled:opacity-50  dark:hover:bg-primary dark:text-zinc-800/90 dark:text-zinc-800"
                    >
                        {isLoading ? (
                            <Loader2 className="w-5 h-5 animate-spin mr-2" />
                        ) : null}
                        {isLoading
                            ? t("membersManager.sendingInvites")
                            : t("membersManager.sendInvite")}
                    </Button>
                    {onCancel && (
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={onCancel}
                            className="w-full h-12 text-neutral-500 font-normal hover:bg-neutral-100 hover:text-neutral-900 rounded-xl h-11 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-50"
                        >
                            {t("membersManager.cancel")}
                        </Button>
                    )}
                </div>
            </form>
        </div>
    );
};

export default MembersManager;
