import type { Metadata } from "next";
import { CatalogueHome } from "@/components/CatalogueHome";

export const metadata: Metadata = {
  title: "Catalogue",
  description:
    "Every plate on view at Atelier Gallery — Qwen 4, DeepSeek V4.1 Flash, GLM-5.4, JEPA, LeWM and Muse Glimmer 1.5.",
};

export default function CataloguePage() {
  return <CatalogueHome />;
}
