import type { MetadataRoute } from "next";

import { SITE_NAME } from "~/lib/metadata";

// The web app manifest (/manifest.webmanifest): the name and the icons of the favicon set of efolusi/efolusi
// brand/logos/favicons/toolips (public/icon-*.png; src/__tests__/brand-files.test.ts pins them). The colours are the
// light page of the layout's theme-color.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: SITE_NAME,
    start_url: "/",
    display: "browser",
    background_color: "#FAF9F6",
    theme_color: "#FAF9F6",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
