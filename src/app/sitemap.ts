import type { MetadataRoute } from "next";
import { exhibits } from "@/content/gallery";
import { stolenExhibits } from "@/content/stolen";
import { absoluteUrl } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: absoluteUrl("/"),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: absoluteUrl("/catalogue/"),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...[...exhibits, ...stolenExhibits].map((exhibit) => ({
      url: absoluteUrl(`/architectures/${exhibit.slug}/`),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
