import type { Metadata } from "next";
import { CatalogueHome } from "@/components/CatalogueHome";
import { SITE_NAME, SITE_OG_IMAGE, absoluteUrl } from "@/lib/site";

const title = "Catalogue — Atelier Gallery";
const description =
  "Every plate on view at Atelier Gallery — Qwen 4, DeepSeek V4.1 Flash, GLM-5.4, JEPA, LeWM and Muse Glimmer 1.5 — plus the two empty frames left by the December theft: Gemini Carbon and Gemini Hydrogen.";

export const metadata: Metadata = {
  title: "Catalogue",
  description,
  alternates: { canonical: absoluteUrl("/catalogue/") },
  openGraph: {
    title,
    description,
    siteName: SITE_NAME,
    locale: "en_US",
    type: "website",
    url: absoluteUrl("/catalogue/"),
    images: [SITE_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [SITE_OG_IMAGE.url],
  },
};

export default function CataloguePage() {
  return <CatalogueHome />;
}
