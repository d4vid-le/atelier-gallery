import fs from "node:fs";
import path from "node:path";
import { CatalogueHome } from "@/components/CatalogueHome";
import { UnrealHome } from "@/components/UnrealHome";

/**
 * The walkable Unreal museum replaces the catalogue index when its web export is present at
 * public/gallery/index.html. Without that file this page stays on the existing catalogue
 * fallback, so the live site is never broken before the Unreal build lands.
 */
const hasUnrealBuild = fs.existsSync(path.join(process.cwd(), "public", "gallery", "index.html"));

export default function HomePage() {
  return hasUnrealBuild ? <UnrealHome /> : <CatalogueHome />;
}
