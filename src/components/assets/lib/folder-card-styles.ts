import { useInsertionEffect } from "react";

/**
 * The folder card's own CSS: the folder outline mask, the file badges'
 * spring, the line of light, and the shimmer the loading placeholders share.
 *
 * Ported from Nitx Drive (`.drive-folder-*` in nitx-drive-dash's
 * app/globals.css, PR #6), which built the Figma "Folder Card" component
 * (Nitx Drive (Copy), node 3428:239). Hosts never import nitxui's stylesheet
 * and compile its Tailwind classes themselves, so rules Tailwind cannot
 * express (masks, `linear()` springs, `:has()` and keyframes) are injected
 * once into the document head the first time a card renders.
 */
const STYLE_ID = "nitxui-folder-card-styles";

const TAB =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 132 34'%3E%3Cpath d='M0 34V12C0 5.3726 5.3726 0 12 0H94.4161C97.5875 0 100.63 1.2555 102.879 3.492L116.109 16.6519C118.358 18.8885 121.4 20.144 124.572 20.144H132V34Z'/%3E%3C/svg%3E\")";

const MASK_LAYERS = `${TAB},
    linear-gradient(#000, #000),
    linear-gradient(#000, #000),
    radial-gradient(circle at 0 100%, #000 calc(var(--corner) - 0.5px), transparent var(--corner))`;
const MASK_SIZES = `8.25rem 2.125rem,
    calc(100% - var(--corner) + 1px) 100%,
    var(--corner) 100%,
    var(--corner) var(--corner)`;
const MASK_POSITIONS = `0 0,
    0 var(--tab-drop),
    100% calc(var(--tab-drop) + var(--corner) - 1px),
    100% var(--tab-drop)`;

export const FOLDER_CARD_CSS = `
.nitxui-folder-front {
  --tab-drop: 1.259rem;
  --corner: 0.75rem;
  border-radius: var(--corner);
  transform-origin: 50% 100%;
  -webkit-mask-image: ${MASK_LAYERS};
  mask-image: ${MASK_LAYERS};
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
  -webkit-mask-size: ${MASK_SIZES};
  mask-size: ${MASK_SIZES};
  -webkit-mask-position: ${MASK_POSITIONS};
  mask-position: ${MASK_POSITIONS};
}
.nitxui-folder-card {
  --nitxui-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
}
@supports (transition-timing-function: linear(0, 1)) {
  .nitxui-folder-card {
    --nitxui-spring: linear(0, 0.024, 0.088, 0.179, 0.287, 0.402, 0.519, 0.63, 0.732, 0.823, 0.901, 0.965, 1.015, 1.053, 1.08, 1.097, 1.105, 1.107, 1.103, 1.095, 1.085, 1.073, 1.061, 1.048, 1.037, 1.026, 1.017, 1.009, 1.002, 0.997, 0.993, 0.991, 0.989, 0.989, 0.989, 0.989, 0.99, 0.991, 0.993, 0.994, 0.995, 0.996, 0.997, 0.998, 1);
  }
}
.nitxui-folder-file {
  transform-box: fill-box;
  transform-origin: 50% 100%;
  transform: translate(var(--dx), var(--dy)) rotate(var(--r)) scale(0.92);
  opacity: 0;
  transition:
    transform 340ms cubic-bezier(0.55, 0, 0.8, 0.3) var(--leave),
    opacity 120ms linear calc(var(--leave) + 220ms);
}
.nitxui-folder-sheen {
  transform: translateX(-140%) skewX(-18deg);
}
.nitxui-folder-card:focus-visible .nitxui-folder-file,
.nitxui-folder-card:has([data-state="open"]) .nitxui-folder-file {
  transform: none;
  opacity: 1;
  transition:
    transform 900ms var(--nitxui-spring) var(--enter),
    opacity 140ms linear var(--enter);
}
.nitxui-folder-card:focus-visible .nitxui-folder-sheen {
  transform: translateX(290%) skewX(-18deg);
  transition: transform 1100ms cubic-bezier(0.3, 0, 0.2, 1) 120ms;
}
@media (hover: hover) {
  .nitxui-folder-card:hover .nitxui-folder-file {
    transform: none;
    opacity: 1;
    transition:
      transform 900ms var(--nitxui-spring) var(--enter),
      opacity 140ms linear var(--enter);
  }
  .nitxui-folder-card:hover .nitxui-folder-sheen {
    transform: translateX(290%) skewX(-18deg);
    transition: transform 1100ms cubic-bezier(0.3, 0, 0.2, 1) 120ms;
  }
}
@keyframes nitxui-folder-sweep {
  0% { transform: translateX(-140%) skewX(-18deg); }
  70%, 100% { transform: translateX(290%) skewX(-18deg); }
}
.nitxui-skeleton-sheen {
  transform: translateX(-140%) skewX(-18deg);
  animation: nitxui-folder-sweep 1.8s cubic-bezier(0.3, 0, 0.2, 1) var(--nitxui-sweep-delay, 0ms) infinite;
}
@media (prefers-reduced-motion: reduce) {
  .nitxui-folder-card .nitxui-folder-file {
    transform: none;
    transition: opacity 150ms linear;
  }
  .nitxui-folder-card .nitxui-folder-sheen,
  .nitxui-skeleton-sheen {
    display: none;
  }
}
`;

/** Puts the folder card CSS in the document head once, before layout. */
export function useFolderCardStyles(): void {
  useInsertionEffect(() => {
    if (typeof document === "undefined") return;
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = FOLDER_CARD_CSS;
    document.head.appendChild(style);
  }, []);
}
