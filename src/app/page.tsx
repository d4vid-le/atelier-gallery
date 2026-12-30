import fs from "node:fs";
import path from "node:path";
import { CatalogueHome } from "@/components/CatalogueHome";
import { MuseumHandoff } from "@/components/MuseumHandoff";

// The Unreal Engine web build is staged into public/gallery/ before `next build` (see
// public/gallery/README.md). Without it — fresh clones and local dev — the catalogue stays home.
const hasGallery = fs.existsSync(path.join(process.cwd(), "public", "gallery", "index.html"));

export default function HomePage() {
  return hasGallery ? <MuseumHandoff /> : <CatalogueHome />;
}
