import { DRIVE_TILE_DARK, DRIVE_TILE_LIGHT } from "./drive-tile-images";

export interface NitxProduct {
  id: string;
  title: string;
  /** Logo on a light surface. */
  image: string;
  /** Logo on a dark surface. */
  dark_image: string;
  url: string;
}

/**
 * The Nitx products a signed-in user can move between, in the order every
 * list shows them. Shared by the product switcher and the account menu.
 * `process.env` is read here, in full, so the host's bundler can inline it.
 */
export function getNitxProducts(authUser: number | string): NitxProduct[] {
  return [
    {
      id: "nitx-signage",
      title: "Nitx Signage",
      image: "https://cdn-new.nitx.app/nitx-assets/ProductLight/signage-icon.svg",
      dark_image: "https://cdn-new.nitx.app/nitx-assets/productsIconDark/signage-dark.svg",
      url: `${process.env.NEXT_PUBLIC_NITX_SIGNAGE_URL}/${authUser}` || "#",
    },
    {
      id: "nitx-publisher",
      title: "Nitx Publisher",
      image: "https://cdn-new.nitx.app/nitx-assets/ProductLight/publisher-logo.svg",
      dark_image: "https://cdn-new.nitx.app/nitx-assets/productsIconDark/publisher-dark.svg",
      url: `${process.env.NEXT_PUBLIC_NITX_PUBLISHER_URL}/${authUser}` || "#",
    },
    {
      id: "nitx-ads",
      title: "Nitx Ads",
      image: "https://cdn-new.nitx.app/nitx-assets/ProductLight/ads-logo.svg",
      dark_image: "https://cdn-new.nitx.app/nitx-assets/productsIconDark/ads-dark.svg",
      url: `${process.env.NEXT_PUBLIC_NITX_ADS_URL}/${authUser}` || "#",
    },
    {
      id: "nitx-studio",
      title: "Nitx Studio",
      image: "https://cdn-new.nitx.app/nitx-assets/ProductLight/studio-logo.svg",
      dark_image: "https://cdn-new.nitx.app/nitx-assets/productsIconDark/studio-dark.svg",
      url: `${process.env.NEXT_PUBLIC_NITX_STUDIO_URL}/${authUser}` || "#",
    },
    {
      id: "nitx-reach",
      title: "Nitx Reach",
      image: "https://res.cloudinary.com/dj3rzny5p/image/upload/v1765777010/Nitx_Reach_Group_1_h6bsbj.svg",
      dark_image: "https://cdn-new.nitx.app/nitx-assets/productsIconDark/reach-dark.svg",
      url: `${process.env.NEXT_PUBLIC_NITX_REACH_URL}/${authUser}` || "#",
    },
    // A product built without Drive's URL leaves the tile out instead of
    // linking to "undefined".
    ...(process.env.NEXT_PUBLIC_NITX_DRIVE_URL
      ? [
          {
            id: "nitx-drive",
            title: "Nitx Drive",
            image: DRIVE_TILE_LIGHT,
            dark_image: DRIVE_TILE_DARK,
            url: `${process.env.NEXT_PUBLIC_NITX_DRIVE_URL}/${authUser}`,
          },
        ]
      : []),
  ];
}
