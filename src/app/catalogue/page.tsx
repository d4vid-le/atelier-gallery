import type { Metadata } from "next";
import { CatalogueHome } from "@/components/CatalogueHome";

export const metadata: Metadata = {
  title: "Catalogue — Atelier Gallery",
  description:
    "The catalogue of Atelier Gallery: six machine architectures, rebuilt as three-dimensional objects you can turn over, open, and read.",
};

export default function CataloguePage() {
  return <CatalogueHome />;
}
