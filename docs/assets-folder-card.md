# Assets: the folder card and loading placeholders (2.3.22)

Task: nitx-ui 6840c733, "Apply the new Figma folder design and roll it out to
all nitxui consumers". Mayowa asked on 2026-12-02 for the Nitx Drive folder
design and "the cool loader" in every product's assets page, and chose the
folder-shaped shimmer as that loader.

## Source

- Design: Figma "Nitx Drive (Copy)", component **Folder Card** (3428:239),
  Default and Hover states.
- Code: ported from Nitx Drive's `FolderCard` (nitx-drive-dash PR #6,
  `components/drive/files/item-cards.tsx` and the `.drive-folder-*` block in
  `app/globals.css`), which was pixel-checked against those states.

## The grid card

`src/components/assets/components/FolderCard.tsx`, grid view only. The list
view keeps its 40px row and small folder glyph.

- 200 tall, a `#DCDCE1` 30% back, and a `bg-primary` folder front cut to the
  folder outline by a CSS mask, so the shape holds at any column width.
- The name sits on the front in `text-primary-foreground`; the menu is the
  Figma kebab at the bottom end. Every folder action is kept: rename (inline
  on the front), move, download, delete and host items from
  `renderMenuItems`.
- Opening: hover, keyboard focus, or an open menu. The XLS, PDF, MP4 and JPG
  badges rise out one after another on a spring, the front leans forward and
  a line of light crosses it. Leaving drops them back, last first. Reduced
  motion gets a plain fade. The badge drawing scales down on cards narrower
  than 246px.
- The card is now focusable (`role="button"`, Enter or Space opens it) with a
  visible focus ring. Select mode shows Drive's check mark top start and a
  primary ring when selected; a drop target gets a dashed primary outline.

## Loading placeholders

On the first load the grid shows one row of folder-shaped placeholders (as
many as the grid has columns) above asset tiles, all in the placeholder grey
with the folder card's line of light sweeping across, staggered card to card.
Loading more assets uses the same tiles. A screen reader hears "Loading
folders and files". Reduced motion drops the sweep.

## CSS delivery

Hosts never import nitxui's stylesheet; they compile its Tailwind classes. The
rules Tailwind cannot express (the mask, `linear()` spring, `:has()` and the
keyframes) live in `lib/folder-card-styles.ts` and are injected once into the
document head by `useFolderCardStyles()`. No host change is needed beyond the
version bump.

## Verified

In nitx-ads-dash (a clone with this build in node_modules, mocked assets and
spaces): Default and Hover against the Figma export at 246 wide, hover timing,
keyboard focus, open menu, select mode, list view, dark mode, Arabic and a
390px phone. Storybook stories are in `src/stories/FolderCard.stories.tsx`;
`storybook dev` itself fails to compile on dev (a webpack "reading 'tap'"
error from `.storybook/main.cts`), unrelated to this change.

## Open questions (for UI design)

1. In Arabic the folder tab stays on the start-left, as in Drive.
2. Hosts whose dark `primary` is white get a white front with dark text.
