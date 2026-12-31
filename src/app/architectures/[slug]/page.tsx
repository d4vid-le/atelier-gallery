import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { ExhibitNotes } from "@/components/ExhibitNotes";
import { ExhibitStage } from "@/components/ExhibitStage";
import { SiteFooter } from "@/components/SiteFooter";
import { StolenExhibit } from "@/components/StolenExhibit";
import { exhibitContent } from "@/content/exhibits";
import { exhibits, getExhibit } from "@/content/gallery";
import { getStolenExhibit, stolenExhibits } from "@/content/stolen";
import { SITE_NAME, absoluteUrl, exhibitOgImage } from "@/lib/site";
import "@/styles/exhibit.css";

type ExhibitPageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return [...exhibits, ...stolenExhibits].map((exhibit) => ({ slug: exhibit.slug }));
}

export async function generateMetadata({ params }: ExhibitPageProps): Promise<Metadata> {
  const { slug } = await params;
  const stolen = getStolenExhibit(slug);

  if (stolen) {
    const shareTitle = `${stolen.name} — “${stolen.sculpture}”`;
    const canonical = absoluteUrl(`/architectures/${stolen.slug}/`);
    const image = {
      url: absoluteUrl(stolen.og),
      width: 1200,
      height: 630,
      alt: `${shareTitle} · Atelier Gallery, Plate ${stolen.plate} — ${stolen.statusLabel.toLowerCase()}`,
      type: "image/jpeg",
    };
    return {
      title: `${shareTitle} — ${stolen.statusLabel} frame`,
      description: stolen.dek,
      alternates: { canonical },
      openGraph: {
        title: shareTitle,
        description: stolen.dek,
        siteName: SITE_NAME,
        locale: "en_US",
        type: "article",
        url: canonical,
        images: [image],
      },
      twitter: {
        card: "summary_large_image",
        title: shareTitle,
        description: stolen.dek,
        images: [image.url],
      },
    };
  }

  const exhibit = getExhibit(slug);

  if (!exhibit) {
    return { title: "Exhibit not found" };
  }

  const fullName = `${exhibit.name}${exhibit.suffix ? ` ${exhibit.suffix}` : ""}`;
  const title = `${fullName} — ${exhibit.familyShort}`;
  const shareTitle = `${fullName} — ${exhibit.sculpture}`;
  const canonical = absoluteUrl(`/architectures/${exhibit.slug}/`);
  const image = exhibitOgImage(exhibit.slug, `${shareTitle} · Atelier Gallery, Plate ${exhibit.plate}`);

  return {
    title,
    description: exhibit.dek,
    alternates: { canonical },
    openGraph: {
      title: shareTitle,
      description: exhibit.dek,
      siteName: SITE_NAME,
      locale: "en_US",
      type: "article",
      url: canonical,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description: exhibit.dek,
      images: [image.url],
    },
  };
}

export default async function ExhibitPage({ params }: ExhibitPageProps) {
  const { slug } = await params;
  const stolen = getStolenExhibit(slug);

  if (stolen) {
    return <StolenExhibit exhibit={stolen} />;
  }

  const content = exhibitContent[slug];
  const exhibit = getExhibit(slug);

  if (!content || !exhibit) {
    notFound();
  }

  const fullName = `${exhibit.name} ${exhibit.suffix ?? ""}`.trim();

  return (
    <div
      className="exhibit-page"
      data-scene={exhibit.scene}
      style={
        {
          "--accent": exhibit.accent,
          "--accent-soft": exhibit.accentSoft,
          "--formula-a": exhibit.formulaA,
          "--formula-b": exhibit.formulaB,
        } as CSSProperties
      }
    >
      <main id="main">
        <article>
          <ExhibitStage
            chapters={content.chapters}
            poster={exhibit.poster ?? "/posters/qwen4-column.jpg"}
            exhibitName={fullName}
            plate={exhibit.plate}
            slug={exhibit.slug}
            scene={exhibit.scene}
            stageNote={exhibit.stageNote}
          />

          <header id="exhibit-info" className="exhibit-head container">
            <div className="exhibit-head__top">
              <span className="exhibit-head__meta exhibit-head__meta--left">
                The exhibit
              </span>
              <span className="exhibit-head__meta">
                {exhibit.maker} · {exhibit.family}
              </span>
            </div>

            <div className="exhibit-head__main">
              <div className="exhibit-head__title-wrap">
                <p className="eyebrow exhibit-head__eyebrow">
                  <span className="eyebrow__index">Plate {exhibit.plate}</span>
                  <span className="eyebrow__rule" aria-hidden="true" />
                  {exhibit.sculpture}
                </p>
                <h1
                  className="exhibit-head__title"
                  aria-label={`${exhibit.name}${exhibit.suffix ? ` ${exhibit.suffix}` : ""}`}
                >
                  {exhibit.name}
                  <span className="exhibit-head__suffix">{exhibit.suffix}</span>
                </h1>
              </div>

              <div className="exhibit-head__aside">
                <p className="exhibit-head__dek">{exhibit.dek}</p>
                <ul className="exhibit-tags" aria-label="At a glance">
                  {exhibit.tags.map((tag) => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>
              </div>
            </div>

            <dl className="exhibit-facts">
              {exhibit.facts.map((fact) => (
                <div className="exhibit-fact" key={fact.label}>
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          </header>

          <ExhibitNotes content={content} />
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
