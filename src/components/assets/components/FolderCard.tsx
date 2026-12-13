"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Check,
  Download,
  EllipsisVertical,
  FilePenLine,
  Folder as FolderIcon,
  Trash2,
} from "lucide-react";

import { Input } from "../../ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../../ui/tooltip";
import { cn } from "../../../lib/utils";
import { useNitxUiTranslation } from "../../../i18n/nitxuilib";
import { useFolderCardStyles } from "../lib/folder-card-styles";
import { useAssetsStore, type AssetsViewType } from "../hooks/use-assets-store";
import {
  assetCardIconButtonClass,
  assetListCellMdClass,
  assetListColumnsClass,
  assetListRowClass,
  formatAddedDate,
} from "../lib/card-styles";
import type { Folder } from "../types";

const MoveIcon = (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="18"
    height="19"
    viewBox="0 0 18 19"
    fill="none"
  >
    <path
      d="M1.5 9.0498V5.26212C1.5 4.60022 1.5 4.26927 1.55201 3.99359C1.78098 2.78004 2.73023 1.83078 3.94379 1.60182C4.21946 1.5498 4.55041 1.5498 5.21231 1.5498C5.50232 1.5498 5.64732 1.5498 5.78668 1.56284C6.38749 1.61902 6.95739 1.85508 7.42196 2.24019C7.52971 2.32952 7.63224 2.43205 7.83731 2.63712L8.25 3.04981C8.86183 3.66164 9.16775 3.96756 9.53409 4.17137C9.73533 4.28334 9.94879 4.37176 10.1703 4.43489C10.5734 4.5498 11.0061 4.5498 11.8713 4.5498H12.1516C14.1258 4.5498 15.113 4.5498 15.7546 5.1269C15.8136 5.17999 15.8698 5.23616 15.9229 5.29518C16.5 5.93682 16.5 6.92396 16.5 8.89823V10.5498C16.5 13.3782 16.5 14.7924 15.6213 15.6711C14.7426 16.5498 13.3284 16.5498 10.5 16.5498H7.5C4.67157 16.5498 3.25736 16.5498 2.37868 15.6711C1.88879 15.1812 1.67203 14.5249 1.57612 13.5498"
      stroke="currentColor"
      strokeWidth="1.1"
      strokeLinecap="round"
    />
    <path
      d="M1.5 11.2998C6.33274 11.2998 4.91726 11.2998 9.75 11.2998M9.75 11.2998L6.65625 9.0498M9.75 11.2998L6.65625 13.5498"
      stroke="currentColor"
      strokeWidth="1.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

type FileStyle = React.CSSProperties & Record<`--${string}`, string>;

/**
 * Where each badge waits inside the folder, from the card's Default state:
 * the offset to its hover position, the turn that stands it upright, and its
 * place in the wave going out and coming back.
 */
const fileStyle = (
  dx: number,
  dy: number,
  turn: number,
  order: number
): FileStyle => ({
  "--dx": `${dx}px`,
  "--dy": `${dy}px`,
  "--r": `${turn}deg`,
  "--enter": `${order * 45}ms`,
  "--leave": `${(3 - order) * 35}ms`,
});

/**
 * The four file badges (XLS, PDF, MP4, JPG) at their Hover positions, from
 * the Figma export. They sit below the front and rise out on hover. The
 * drawing is 246 wide and scales down with a narrower card.
 */
const FolderFiles = () => (
  <svg
    viewBox="0 0 246 110"
    fill="none"
    aria-hidden
    className="pointer-events-none absolute start-1/2 top-0 h-auto w-full max-w-[15.375rem] -translate-x-1/2 overflow-visible rtl:translate-x-1/2"
  >
    <g className="nitxui-folder-file" style={fileStyle(3.8, 67.8, 5.8, 0)}>
      <path d="M27.9493 42.5543C27.3916 37.0597 31.3937 32.1533 36.8883 31.5956L46.5179 30.6182C46.7288 30.5968 46.938 30.6146 47.1416 30.6732C49.9141 31.4685 70.9016 37.4888 80.2675 40.1755C80.9228 40.3634 81.3917 40.9296 81.4605 41.6076L85.7224 83.5968C86.2801 89.0916 82.2781 93.9978 76.7833 94.5555L43.6203 97.9215C38.1257 98.4792 33.2194 94.4772 32.6617 88.9824L27.9493 42.5543Z" fill="#10B981" />
      <path d="M46.8408 30.6169C46.9423 30.6263 47.0427 30.6451 47.1421 30.6736C49.9146 31.4689 70.9021 37.4893 80.268 40.176C80.5865 40.2673 80.8611 40.4481 81.0671 40.6878L73.6824 47.5282C71.1013 49.9191 67.1065 49.8927 64.5573 47.468L46.8408 30.6169Z" fill="#B4FFE6" />
      <path d="M48.0751 55.9975L61.0087 54.6847C62.3823 54.5453 63.6089 55.5459 63.7483 56.9195L64.8591 67.8633C64.9985 69.2369 63.998 70.4635 62.6243 70.603L49.6908 71.9157C48.3171 72.0551 47.0905 71.0546 46.9511 69.6809L45.8403 58.7372C45.7009 57.3635 46.7015 56.1369 48.0751 55.9975Z M46.1938 62.2193L64.1018 60.4016M46.6987 67.1937L64.6067 65.3761M52.0547 55.5936L53.6703 71.5118" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </g>
    <g className="nitxui-folder-file" style={fileStyle(0.6, 71.4, 0.8, 1)}>
      <path d="M73.968 37.8103C73.8913 32.288 78.3058 27.7491 83.8281 27.6724L93.5062 27.538C93.7183 27.535 93.925 27.571 94.1228 27.647C96.8154 28.681 117.198 36.5076 126.294 40.0004C126.931 40.2446 127.349 40.8495 127.358 41.531L127.944 83.7319C128.021 89.2543 123.606 93.7931 118.084 93.8698L84.7538 94.3326C79.2315 94.4093 74.6926 89.9949 74.6159 84.4724L73.968 37.8103Z" fill="#EE4C2C" />
      <path d="M93.8281 27.5648C93.9284 27.5829 94.0268 27.6104 94.1233 27.6475C96.8159 28.6814 117.199 36.508 126.295 40.0008C126.604 40.1196 126.862 40.3236 127.046 40.5803L119.094 46.7511C116.314 48.9079 112.337 48.5335 110.009 45.8958L93.8281 27.5648Z" fill="#F6A595" />
      <path d="M94.2644 52.0488L105.263 51.896C106.644 51.8769 107.779 52.9805 107.798 54.3611L107.978 67.3598C107.998 68.7404 106.894 69.8751 105.513 69.8943L94.5143 70.047C93.1338 70.0662 91.999 68.9626 91.9799 67.582L91.7994 54.5833C91.7802 53.2027 92.8838 52.068 94.2644 52.0488Z M95.834 57.0274L103.833 56.9163M95.8895 61.027L103.889 60.9159M95.9451 65.0266L100.945 64.9572" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </g>
    <g className="nitxui-folder-file" style={fileStyle(-3.8, 75.5, -5.2, 2)}>
      <path d="M120.485 36.8075C120.985 31.3075 125.85 27.2549 131.35 27.7558L140.99 28.6338C141.201 28.6531 141.403 28.7105 141.591 28.8068C144.161 30.1165 163.614 40.0308 172.295 44.4552C172.903 44.7647 173.255 45.41 173.193 46.0887L169.365 88.1196C168.864 93.6199 163.999 97.6723 158.499 97.1713L125.303 94.1477C119.803 93.6467 115.75 88.782 116.251 83.2818L120.485 36.8075Z" fill="#FF8C00" />
      <path d="M141.307 28.694C141.404 28.7226 141.499 28.7602 141.592 28.8071C144.161 30.1168 163.615 40.0312 172.296 44.4556C172.591 44.6061 172.826 44.836 172.982 45.1105L164.428 50.4162C161.438 52.2707 157.522 51.4826 155.482 48.616L141.307 28.694Z" fill="#FFC57F" />
      <path d="M153.321 63.4996C152.87 68.4497 148.492 72.097 143.542 71.6462C138.592 71.1953 134.945 66.817 135.396 61.8669C135.846 56.9168 140.225 53.2695 145.175 53.7204C150.125 54.1712 153.772 58.5496 153.321 63.4996Z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M142.685 59.0163L142.05 65.9874L147.844 63.0008L142.685 59.0163Z" fill="white" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </g>
    <g className="nitxui-folder-file" style={fileStyle(-7.7, 78.5, -10.2, 3)}>
      <path d="M166.627 40.4646C167.605 35.0291 172.805 31.4159 178.24 32.3943L187.766 34.1091C187.975 34.1466 188.171 34.2214 188.351 34.3338C190.796 35.8625 209.312 47.4346 217.574 52.5988C218.152 52.96 218.447 53.6335 218.326 54.3043L210.849 95.8416C209.871 101.277 204.671 104.89 199.236 103.912L166.43 98.0065C160.994 97.0281 157.381 91.8287 158.359 86.3931L166.627 40.4646Z" fill="#2196F3" />
      <path d="M188.076 34.1967C188.171 34.2337 188.262 34.2795 188.35 34.3342C190.796 35.8629 209.311 47.435 217.574 52.5992C217.855 52.7748 218.069 53.0243 218.201 53.3114L209.217 57.8514C206.076 59.4382 202.244 58.3118 200.462 55.2783L188.076 34.1967Z" fill="#90CAF9" />
      <path d="M183.608 59.4038L196.402 61.7069C197.761 61.9515 198.664 63.2514 198.42 64.6103L196.471 75.4363C196.226 76.7952 194.927 77.6984 193.568 77.4538L180.773 75.1508C179.414 74.9061 178.511 73.6063 178.756 72.2474L180.705 61.4214C180.949 60.0625 182.249 59.1592 183.608 59.4038Z M187.761 66.2479C187.585 67.2263 186.649 67.8767 185.671 67.7006C184.692 67.5245 184.042 66.5885 184.218 65.6102C184.394 64.6318 185.33 63.9814 186.309 64.1575C187.287 64.3336 187.937 65.2695 187.761 66.2479Z M196.825 73.4679L193.193 68.2419L182.249 75.4165" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  </svg>
);

/** Whether the browser can run the spring as a WAAPI easing. */
const springEasing = () =>
  typeof CSS !== "undefined" &&
  CSS.supports("transition-timing-function", "linear(0, 1)")
    ? "linear(0, 0.06, 0.22, 0.45, 0.68, 0.86, 0.98, 1.04, 1.06, 1.05, 1.03, 1.01, 1, 0.99, 1)"
    : "cubic-bezier(0.34, 1.56, 0.64, 1)";

/**
 * As the files push out, the front leans towards the viewer and springs back.
 * It runs to the end once started, so leaving mid-way never snaps it.
 */
const leanFront = (front: HTMLElement | null) => {
  if (!front || typeof front.animate !== "function") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (front.getAnimations().some((a) => a.playState === "running")) return;
  front.animate(
    [
      { transform: "perspective(43.75rem) rotateX(0deg)" },
      {
        transform: "perspective(43.75rem) rotateX(-7deg)",
        offset: 0.26,
        easing: springEasing(),
      },
      { transform: "perspective(43.75rem) rotateX(0deg)" },
    ],
    { duration: 820, easing: "cubic-bezier(0.2, 0, 0, 1)" }
  );
};

/** The card's three dots, from the Figma Folder Card (heavier than lucide's). */
const KebabIcon = () => (
  <svg width="4" height="14" viewBox="0 0 4 14" fill="none" aria-hidden>
    <path d="M1.55556 3.11111C0.696446 3.11111 0 2.41466 0 1.55556C0 0.696446 0.696446 0 1.55556 0C2.41467 0 3.11111 0.696446 3.11111 1.55556C3.11111 2.41466 2.41467 3.11111 1.55556 3.11111Z" fill="currentColor" />
    <path d="M1.55556 8.55556C0.696446 8.55556 0 7.85911 0 7C0 6.14089 0.696446 5.44444 1.55556 5.44444C2.41467 5.44444 3.11111 6.14089 3.11111 7C3.11111 7.85911 2.41467 8.55556 1.55556 8.55556Z" fill="currentColor" />
    <path d="M1.55556 14C0.696446 14 0 13.3036 0 12.4444C0 11.5853 0.696446 10.8889 1.55556 10.8889C2.41467 10.8889 3.11111 11.5853 3.11111 12.4444C3.11111 13.3036 2.41467 14 1.55556 14Z" fill="currentColor" />
  </svg>
);

/**
 * The grid card's shape, shared by the card and its loading placeholder.
 * Folders and assets sit in one grid, so the card fills the row the tallest
 * tile in it sets, and 12.5rem is the floor a row of folders alone stands at.
 */
const folderGridClass =
  "relative h-full min-h-[12.5rem] select-none overflow-hidden rounded-[0.958rem]";

interface FolderCardProps {
  data: Folder;
  viewType?: AssetsViewType;
  allowSelect?: boolean;
  selected?: boolean;
  onClick?: (e: React.MouseEvent, folder: Folder) => void;
  onMove?: (itemId: string, type: "asset" | "folder") => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDragEnter?: (e: React.DragEvent) => void;
  onDragLeave?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
  isDropTarget?: boolean;
  onDelete?: () => void;
  onRename?: (newName: string) => void | Promise<void>;
  onDownload?: (folder: Folder) => void;
  onMouseEnter?: () => void;
  /** Extra dropdown menu items (e.g. signage's "create sequence"). */
  renderMenuItems?: (folder: Folder) => React.ReactNode;
}

/**
 * In the grid a folder is the Nitx Drive folder card (Figma "Folder Card",
 * Nitx Drive (Copy) 3428:239): a grey back with a primary folder front, 200
 * tall, that opens on hover, keyboard focus or an open menu. The file badges
 * rise out on a spring, the front leans forward and a line of light crosses
 * it. In the list a folder stays one 40px row on the shared column template,
 * so it lines up with assets.
 */
const FolderCard = React.forwardRef<HTMLDivElement, FolderCardProps>(
  (
    {
      data,
      viewType = "grid",
      allowSelect = false,
      selected = false,
      onClick,
      onMove,
      onDragOver,
      onDragEnter,
      onDragLeave,
      onDrop,
      isDropTarget = false,
      onDelete,
      onRename,
      onDownload,
      onMouseEnter,
      renderMenuItems,
    },
    ref
  ) => {
    const { t } = useNitxUiTranslation();
    useFolderCardStyles();
    const frontRef = useRef<HTMLDivElement>(null);
    const renamingItemId = useAssetsStore((s) => s.renamingItemId);
    const setRenamingItemId = useAssetsStore((s) => s.setRenamingItemId);
    // Menu open state is shared across cards so only one can be open at a time.
    const openMenuId = useAssetsStore((s) => s.openMenuId);
    const setOpenMenuId = useAssetsStore((s) => s.setOpenMenuId);

    const isList = viewType !== "grid";
    const isRenaming = renamingItemId === data.id;
    const [newTitle, setNewTitle] = useState(data.name);
    const inputRef = useRef<HTMLInputElement>(null);
    const isCancelledRef = useRef(false);

    useEffect(() => {
      setNewTitle(data.name);
    }, [data.name]);

    useEffect(() => {
      if (!isRenaming) return;

      setNewTitle(data.name);

      const frame = requestAnimationFrame(() => {
        if (inputRef.current) {
          inputRef.current.focus();
          inputRef.current.select();
        }
      });
      return () => cancelAnimationFrame(frame);
    }, [isRenaming, data.name]);

    const handleRename = useCallback(async () => {
      const trimmed = newTitle.trim();
      if (data.name !== trimmed && trimmed !== "") {
        if (onRename) {
          await onRename(trimmed);
        }
      } else {
        setNewTitle(data.name);
      }
      setRenamingItemId(null);
    }, [data.name, newTitle, onRename, setRenamingItemId]);

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
          isCancelledRef.current = false;
          handleRename();
          e.currentTarget.blur();
        } else if (e.key === "Escape") {
          isCancelledRef.current = true;
          setRenamingItemId(null);
          setNewTitle(data.name);
          e.currentTarget.blur();
        }
      },
      [handleRename, data.name, setRenamingItemId]
    );

    const handleBlur = useCallback(() => {
      if (!isCancelledRef.current) {
        handleRename();
      }
      isCancelledRef.current = false;
    }, [handleRename]);

    const itemCount = `${data.assets_count || 0} ${
      data.assets_count === 1
        ? t("assets.folderCard.item")
        : t("assets.folderCard.items")
    }`;

    const nameCell = (
      <div className="flex items-center gap-2.5 min-w-0">
        {allowSelect && (
          <span
            className={cn(
              "size-4 shrink-0 rounded-[5px] border flex items-center justify-center",
              selected
                ? "border-[#0000FF] bg-[#0000FF] text-white"
                : "border-zinc-300 bg-white text-transparent dark:border-zinc-600 dark:bg-zinc-900"
            )}
            aria-hidden
          >
            {selected && <Check className="size-3 stroke-[3]" />}
          </span>
        )}
        <FolderIcon
          className="size-5 shrink-0 fill-[#0000FF] text-[#0000FF] dark:fill-blue-400 dark:text-blue-400"
          aria-hidden
        />
        {isRenaming ? (
          <Input
            ref={inputRef}
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={handleBlur}
            onFocus={(e) => e.currentTarget.select()}
            maxLength={50}
            className="h-7 rounded-[8px] px-2 text-sm"
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate text-start pointer-events-none">
                {data.name}
              </span>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              {data.name} · {itemCount}
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    );

    // The options menu, the same in both views. Only its trigger differs: a
    // 28px icon button in the list, a white kebab on the grid card's front.
    const renderMenu = (trigger: React.ReactNode) => (
      <DropdownMenu
        open={openMenuId === data.id}
        onOpenChange={(value) => setOpenMenuId(value ? data.id : null)}
      >
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger disabled={allowSelect} asChild>
              {trigger}
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent>
            <p>{t("assets.folderCard.moreOptions")}</p>
          </TooltipContent>
        </Tooltip>
        <DropdownMenuContent
          align="end"
          className="rounded-[14px] corner-squircle min-w-[160px] p-1"
          onClick={(e) => e.stopPropagation()}
          onCloseAutoFocus={(event) => event.preventDefault()}
        >
          {renderMenuItems?.(data)}
          <DropdownMenuItem
            className="flex gap-3 rounded-[8px] px-2.5 py-1.5 text-xs cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              setRenamingItemId(data.id);
            }}
          >
            <FilePenLine className="size-4 stroke-[1.5]" />
            {t("assets.folderCard.rename")}
          </DropdownMenuItem>
          {onMove && (
            <DropdownMenuItem
              className="flex gap-3 rounded-[8px] px-2.5 py-1.5 text-xs cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onMove(data.id, "folder");
              }}
            >
              {MoveIcon}
              {t("assets.folderCard.moveTo")}
            </DropdownMenuItem>
          )}
          {onDownload && (
            <DropdownMenuItem
              className="flex gap-3 rounded-[8px] px-2.5 py-1.5 text-xs cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onDownload(data);
              }}
            >
              <Download className="size-4 stroke-[1.5]" />
              {t("assets.folderCard.download")}
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="flex gap-3 rounded-[8px] px-2.5 py-1.5 text-xs text-red-600 focus:text-red-700 focus:bg-red-50 dark:focus:bg-red-950/40 cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              onDelete?.();
            }}
          >
            <Trash2 className="size-4" /> {t("assets.folderCard.delete")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );

    if (isList) {
      return (
        <TooltipProvider>
          <div
            ref={ref}
            className={cn(
              "group relative isolate cursor-pointer transition-colors ps-3 pe-1.5",
              assetListRowClass,
              assetListColumnsClass,
              selected
                ? "border-[#0000FF] bg-blue-50/60 dark:bg-blue-950/30"
                : "hover:border-zinc-300 dark:hover:border-zinc-700",
              isDropTarget &&
                "border-[#0000FF] border-dashed bg-blue-50/60 dark:bg-blue-950/30"
            )}
            onClick={(e) => {
              if (!isRenaming && onClick) onClick(e, data);
            }}
            onMouseEnter={onMouseEnter}
            data-asset-id={data.id}
            onDragOver={onDragOver}
            onDragEnter={onDragEnter}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
          >
            {nameCell}
            <span
              className={cn(
                assetListCellMdClass,
                "text-xs text-zinc-600 dark:text-zinc-400 truncate"
              )}
            >
              {itemCount}
            </span>
            <span
              className={cn(
                assetListCellMdClass,
                "text-xs text-zinc-600 dark:text-zinc-400 truncate"
              )}
            >
              {formatAddedDate(data.created_at)}
            </span>
            <div
              className="flex items-center justify-end shrink-0"
              data-nitxui-card-actions=""
              // Card-level onClick navigates into the folder; the actions area must not trigger it.
              onClick={(e) => e.stopPropagation()}
            >
              {renderMenu(
                <button
                  type="button"
                  className={assetCardIconButtonClass}
                  aria-label={t("assets.folderCard.moreOptions")}
                  onClick={(e) => e.stopPropagation()}
                >
                  <EllipsisVertical className="size-4" aria-hidden />
                </button>
              )}
            </div>
          </div>
        </TooltipProvider>
      );
    }

    return (
      <TooltipProvider>
        <div
          ref={ref}
          role="button"
          tabIndex={0}
          aria-label={`${data.name}, ${itemCount}`}
          aria-pressed={allowSelect ? selected : undefined}
          className={cn(
            "nitxui-folder-card",
            folderGridClass,
            "cursor-pointer bg-[#DCDCE1]/30 outline-none dark:bg-zinc-900 lg:overflow-visible",
            "focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
            selected && "ring-2 ring-primary",
            isDropTarget &&
              "outline-dashed outline-2 outline-offset-2 outline-primary"
          )}
          onClick={(e) => {
            if (!isRenaming && onClick) onClick(e, data);
          }}
          onKeyDown={(e) => {
            // Only the card itself: Enter in the rename field or the menu
            // belongs to them.
            if (e.target !== e.currentTarget || isRenaming) return;
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              // Hosts only stop the event's propagation, so a key press
              // stands in for the click the prop is typed for.
              onClick?.(e as unknown as React.MouseEvent, data);
            }
          }}
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") leanFront(frontRef.current);
          }}
          onMouseEnter={onMouseEnter}
          data-asset-id={data.id}
          onDragOver={onDragOver}
          onDragEnter={onDragEnter}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
        >
          <FolderFiles />

          <div
            ref={frontRef}
            className="nitxui-folder-front absolute inset-x-0 bottom-0 top-[4.0625rem] overflow-hidden bg-primary"
          >
            <span
              aria-hidden
              className="nitxui-folder-sheen pointer-events-none absolute inset-y-0 left-0 w-2/5 bg-gradient-to-r from-white/0 via-white/20 to-white/0"
            />
          </div>

          {allowSelect && (
            <span
              className={cn(
                "absolute start-2 top-2 z-10 flex size-6 items-center justify-center rounded-md border",
                selected
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-white/80 bg-black/30 text-transparent"
              )}
              aria-hidden
            >
              <Check className="size-4" strokeWidth={2.2} />
            </span>
          )}

          {isRenaming ? (
            <Input
              ref={inputRef}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={handleBlur}
              onFocus={(e) => e.currentTarget.select()}
              maxLength={50}
              className="absolute bottom-2.5 start-3 end-9 z-10 h-8 w-auto rounded-[8px] border-primary-foreground/40 bg-primary-foreground/15 px-2 text-sm text-primary-foreground focus-visible:ring-primary-foreground/50"
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="absolute bottom-[0.849rem] start-4 end-9 truncate text-sm font-medium leading-[1.3125rem] text-primary-foreground">
                  {data.name}
                </span>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                {data.name} · {itemCount}
              </TooltipContent>
            </Tooltip>
          )}

          {!allowSelect && (
            <div
              data-nitxui-card-actions=""
              // The card's onClick opens the folder; the menu must not.
              onClick={(e) => e.stopPropagation()}
            >
              {renderMenu(
                <button
                  type="button"
                  aria-label={t("assets.folderCard.moreOptions")}
                  onClick={(e) => e.stopPropagation()}
                  // Anchored to the foot, not 10rem down, so it stays beside
                  // the name when the row stretches the card past 12.5rem.
                  className="absolute end-1 bottom-2 z-10 flex size-8 cursor-pointer items-center justify-center rounded-lg text-primary-foreground outline-none transition-colors hover:bg-primary-foreground/15 focus-visible:ring-2 focus-visible:ring-primary-foreground"
                >
                  <KebabIcon />
                </button>
              )}
            </div>
          )}
        </div>
      </TooltipProvider>
    );
  }
);

FolderCard.displayName = "FolderCard";

/** The line of light the loading placeholders share, offset per card. */
export const SkeletonSheen = ({ index = 0 }: { index?: number }) => (
  <span
    aria-hidden
    className="nitxui-skeleton-sheen pointer-events-none absolute inset-y-0 left-0 w-2/5 bg-gradient-to-r from-white/0 via-white/60 to-white/0 dark:via-white/10"
    style={
      { "--nitxui-sweep-delay": `${(index % 6) * 90}ms` } as React.CSSProperties
    }
  />
);

/**
 * A grid folder card while the list loads: the same back and folder front,
 * in the placeholder grey, with the card's line of light sweeping across.
 */
export const FolderCardSkeleton = ({ index = 0 }: { index?: number }) => {
  useFolderCardStyles();
  return (
    <div
      aria-hidden
      className={cn(folderGridClass, "bg-zinc-100 dark:bg-zinc-900/60")}
    >
      <div className="nitxui-folder-front absolute inset-x-0 bottom-0 top-[4.0625rem] overflow-hidden bg-zinc-200/80 dark:bg-zinc-800">
        <SkeletonSheen index={index} />
        <span className="absolute bottom-[1.1rem] start-4 h-2.5 w-24 max-w-[50%] rounded-full bg-white/70 dark:bg-zinc-700" />
      </div>
    </div>
  );
};

export default FolderCard;
