/**
 * Deployment base path. Empty for root hosting and local development; set
 * NEXT_PUBLIC_BASE_PATH=/atelier-gallery when exporting for a GitHub Pages project site.
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Prefix a root-relative public asset path (e.g. "/posters/x.jpg") with the base path. */
export function withBasePath(path: string): string {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  return `${BASE_PATH}${path}`;
}
