import { BASE_PATH, withBasePath } from "./basePath";

/**
 * Canonical origin of the deployed site, without a trailing slash.
 * Override with NEXT_PUBLIC_SITE_URL for another host; the base path still comes from
 * NEXT_PUBLIC_BASE_PATH (e.g. /atelier-gallery on GitHub Pages).
 */
export const SITE_ORIGIN = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://d4vid-le.github.io").replace(
  /\/+$/,
  "",
);

export const SITE_NAME = "Atelier Gallery";

export const SITE_TITLE = "Atelier Gallery — Machine architectures, made visible";

export const SITE_DESCRIPTION =
  "A growing museum of machine architectures, rebuilt as three-dimensional objects you can turn over, open, and read. Plate 01: Qwen 4.";

export const SITE_OG_IMAGE = {
  url: `${SITE_ORIGIN}${withBasePath("/og/atelier-gallery.jpg")}`,
  width: 1200,
  height: 630,
  alt: "Atelier Gallery — Machine architectures, made visible.",
  type: "image/jpeg",
};

/** Absolute URL for a site-relative path ("/catalogue/" -> https://host/atelier-gallery/catalogue/). */
export function absoluteUrl(path = "/"): string {
  return `${SITE_ORIGIN}${withBasePath(path)}`;
}

/** Share image for an exhibit card, generated into public/og/exhibit-<slug>.jpg. */
export function exhibitOgImage(slug: string, alt: string) {
  return {
    url: `${SITE_ORIGIN}${withBasePath(`/og/exhibit-${slug}.jpg`)}`,
    width: 1200,
    height: 630,
    alt,
    type: "image/jpeg",
  };
}

export const metadataBase = new URL(`${SITE_ORIGIN}${BASE_PATH}/`);
