"use client";

import { cn } from "../../lib/utils";
import { useNitxUiTranslation } from "../../i18n/nitxuilib";
import { getNitxProducts } from "../product-switcher/nitx-products";

interface NitxAppsGridProps {
  authUser: number | string;
  className?: string;
  /** Called after a tile is chosen, so the surface that holds the grid can close. */
  onSelect?: () => void;
}

/**
 * The "Nitx Apps" block of the mobile account page: one tile per Nitx product.
 * Figma: My Nitx, "Account & App Switcher - Mobile View" (node 17828:454).
 */
export const NitxAppsGrid = ({ authUser, className, onSelect }: NitxAppsGridProps) => {
  const { t } = useNitxUiTranslation();
  const products = getNitxProducts(authUser);

  return (
    <div className={cn("flex w-full flex-col gap-3", className)}>
      <p className="ps-1 text-[13px] font-medium leading-4 text-[#73737d] dark:text-zinc-400">
        {t("userAccount.nitxApps")}
      </p>
      <div className="grid w-full grid-cols-3 gap-2">
        {products.map((product) => (
          <a
            key={product.id}
            id={`account-${product.id}`}
            data-testid={`account-product-${product.id}`}
            href={product.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onSelect}
            className="flex h-[78px] min-w-0 flex-col items-center justify-center gap-2 rounded-[14px] border border-[#dcdce1] bg-white px-1 outline-none transition-colors hover:bg-zinc-50 focus-visible:ring-2 focus-visible:ring-primary dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"
          >
            {/* The product logos are plain remote SVGs, drawn at the 26px slot of the design. */}
            <img src={product.image} alt="" className="size-[26px] object-contain dark:hidden" />
            <img src={product.dark_image} alt="" className="hidden size-[26px] object-contain dark:block" />
            <span className="max-w-full truncate text-[12px] font-medium leading-none text-[#212121] dark:text-zinc-100">
              {product.title}
            </span>
          </a>
        ))}
      </div>
    </div>
  );
};

export default NitxAppsGrid;
