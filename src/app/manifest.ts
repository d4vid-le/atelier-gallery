import type { MetadataRoute } from "next";
import { withBasePath } from "@/lib/basePath";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

// Static export: the route is fully generated at build time.
export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: withBasePath("/"),
    name: SITE_NAME,
    short_name: "Atelier",
    description: SITE_DESCRIPTION,
    lang: "en",
    dir: "ltr",
    start_url: withBasePath("/"),
    scope: withBasePath("/"),
    display: "standalone",
    background_color: "#070809",
    theme_color: "#070809",
    categories: ["art", "education", "entertainment"],
    icons: [
      {
        src: withBasePath("/icon-192.png"),
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: withBasePath("/icon-512.png"),
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: withBasePath("/icon-maskable-512.png"),
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: withBasePath("/icon.svg"),
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
    shortcuts: [
      {
        name: "Catalogue",
        short_name: "Catalogue",
        description: "Every plate at Atelier Gallery, as a page.",
        url: withBasePath("/catalogue/"),
        icons: [{ src: withBasePath("/icon-192.png"), sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
