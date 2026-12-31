import Link from "next/link";
import type { CSSProperties } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { exhibits, forthcoming } from "@/content/gallery";
import { stolenExhibits } from "@/content/stolen";
import { withBasePath } from "@/lib/basePath";
import "@/styles/gallery.css";
import "@/styles/stolen.css";

const baseHeaderLinks = [
  { label: "Museum", href: "/" },
  { label: "Collection", href: "/catalogue/#collection" },
  { label: "Empty frames", href: "/catalogue/#missing" },
  { label: "On the easel", href: "/catalogue/#easel" },
  { label: "Method", href: "/catalogue/#method" },
];

const methodSteps = [
  {
    number: "01",
    title: "Turn it",
    body: "Every exhibit is a real-time object. Orbit it, move closer, and click a part to see what it does inside the whole.",
  },
  {
    number: "02",
    title: "Follow the signal",
    body: "A guided route moves the camera and takes the machine apart one mechanism at a time, in plain language.",
  },
  {
    number: "03",
    title: "Check the numbers",
    body: "Counts come from model cards, configs, papers and checkpoint headers. Every source sits beside the claim.",
  },
];

export function CatalogueHome() {
  const liveCount = exhibits.length;
  const forthcomingCount = forthcoming.length;
  const stolenCount = stolenExhibits.length;
  const headerLinks = baseHeaderLinks.filter(
    (link) =>
      (link.href !== "/catalogue/#easel" || forthcomingCount > 0) &&
      (link.href !== "/catalogue/#missing" || stolenCount > 0),
  );

  return (
    <>
      <SiteHeader links={headerLinks} />

      <main id="main">
        <section className="hero" aria-labelledby="hero-title">
          <div className="container hero__inner">
            <p className="eyebrow hero__eyebrow reveal">
              <span className="eyebrow__index">Vol. I</span>
              <span className="eyebrow__rule" aria-hidden="true" />
              A collection of machine architectures
            </p>

            <h1 id="hero-title" className="hero__title">
              <span className="hero__line reveal" style={{ animationDelay: "80ms" }}>
                Machine architectures,
              </span>
              <span
                className="hero__line hero__line--offset reveal"
                style={{ animationDelay: "180ms" }}
              >
                <em>
                  made visible<span className="hero__period">.</span>
                </em>
              </span>
            </h1>

            <div className="hero__foot">
              <div className="hero__foot-mark reveal" style={{ animationDelay: "320ms" }}>
                <span className="hero__signal" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <span />
                </span>
                <p className="hero__foot-note">
                  An independent, growing gallery.
                  <br />
                  One architecture at a time, studied closely.
                </p>
              </div>

              <div className="hero__intro-wrap reveal" style={{ animationDelay: "280ms" }}>
                <p className="hero__intro">
                  Atelier is a small museum of the ideas inside modern AI. Each architecture is
                  rebuilt as a three-dimensional object — turn it over, open it, and follow the
                  signal.
                </p>
                <a className="hero__now" href="#collection">
                  <span className="status-dot" aria-hidden="true" />
                  <span className="hero__now-label">Now on view</span>
                  <span className="hero__now-title">
                    {liveCount === 1
                      ? "Plate 01"
                      : `Plates ${exhibits.map((exhibit) => exhibit.plate).join(" & ")}`}
                  </span>
                  <span className="hero__now-arrow" aria-hidden="true">
                    ↓
                  </span>
                </a>
              </div>
            </div>
          </div>
        </section>

        <section id="collection" className="section collection" aria-labelledby="collection-title">
          <div className="container">
            <div className="section-head">
              <p className="eyebrow">
                <span className="eyebrow__index">I</span>
                <span className="eyebrow__rule" aria-hidden="true" />
                The collection
              </p>
              <p className="section-head__aside">
                {String(liveCount).padStart(2, "0")} on view
                {stolenCount > 0 ? ` · ${String(stolenCount).padStart(2, "0")} frames empty` : ""}
                {forthcomingCount > 0
                  ? ` · ${String(forthcomingCount).padStart(2, "0")} in preparation`
                  : ""}
              </p>
            </div>

            <h2 id="collection-title" className="visually-hidden">
              On view
            </h2>

            {exhibits.map((exhibit) => (
              <article
                className="plate-card"
                key={exhibit.slug}
                style={
                  {
                    "--plate-accent": exhibit.accent,
                    "--plate-soft": exhibit.accentSoft,
                  } as CSSProperties
                }
              >
                <div className="plate-card__visual">
                  <div className="plate-card__visual-top">
                    <span className="plate-tag">Plate {exhibit.plate}</span>
                    <span className="plate-status">
                      <span className="status-dot" aria-hidden="true" />
                      Live exhibit
                    </span>
                  </div>

                  <Link
                    href={`/architectures/${exhibit.slug}/`}
                    className="plate-card__image-link"
                    aria-label={`Enter the ${exhibit.name} exhibit`}
                    tabIndex={-1}
                    prefetch={false}
                  >
                    <img
                      src={withBasePath(exhibit.poster ?? "/posters/qwen4-column.jpg")}
                      alt={`${exhibit.sculpture} — a three-dimensional sculptural diagram of ${exhibit.name}${exhibit.suffix ? ` ${exhibit.suffix}` : ""}.`}
                      className="plate-card__image"
                      width={1440}
                      height={1800}
                    />
                    <span className="plate-card__glow" aria-hidden="true" />
                  </Link>

                  <div className="plate-card__visual-bottom">
                    <span className="plate-card__caption">{exhibit.sculpture}</span>
                    <span className="plate-card__scale">
                      Fig. {exhibit.plate} — sculptural diagram
                    </span>
                  </div>
                </div>

                <div className="plate-card__body">
                  <div className="plate-card__meta">
                    <span>{exhibit.maker}</span>
                    <span>{exhibit.year}</span>
                  </div>

                  <h3 className="plate-card__title">
                    <Link
                      href={`/architectures/${exhibit.slug}/`}
                      prefetch={false}
                      aria-label={`${exhibit.name}${exhibit.suffix ? ` ${exhibit.suffix}` : ""}`}
                    >
                      {exhibit.name}
                      {exhibit.suffix ? (
                        <span className="plate-card__suffix">{exhibit.suffix}</span>
                      ) : null}
                    </Link>
                  </h3>

                  <p className="plate-card__family">{exhibit.family}</p>

                  <p className="plate-card__dek">{exhibit.dek}</p>
                  <p className="plate-card__summary">{exhibit.summary}</p>

                  <dl className="plate-card__stats">
                    {exhibit.stats.map((stat) => (
                      <div className="plate-card__stat" key={stat.label}>
                        <dt>{stat.label}</dt>
                        <dd>{stat.value}</dd>
                      </div>
                    ))}
                  </dl>

                  <Link
                    href={`/architectures/${exhibit.slug}/`}
                    className="button-line"
                    prefetch={false}
                  >
                    <span className="button-line__label">Enter the exhibit</span>
                    <span className="button-line__meta">
                      Guided 3D tour · {exhibit.tourStops} stops
                    </span>
                    <span className="button-line__arrow" aria-hidden="true">
                      →
                    </span>
                  </Link>
                </div>
              </article>
            ))}

            {stolenCount > 0 ? (
              <>
                <div id="missing" className="collection-divider">
                  <h2 className="collection-divider__title">
                    Empty <em>frames.</em>
                  </h2>
                  <p className="collection-divider__note">
                    Plates 07 &amp; 08 · the Rotunda and the Main Painting Gallery · missing since 24–25 December 2026
                  </p>
                </div>

                {stolenExhibits.map((exhibit) => (
                  <article
                    className="plate-card plate-card--stolen"
                    key={exhibit.slug}
                    style={
                      {
                        "--plate-accent": exhibit.accent,
                        "--plate-soft": exhibit.accentSoft,
                      } as CSSProperties
                    }
                  >
                    <div className="plate-card__visual">
                      <div className="plate-card__visual-top">
                        <span className="plate-tag">Plate {exhibit.plate}</span>
                        <span className="plate-status">
                          <span className="status-dot" aria-hidden="true" />
                          {exhibit.statusLabel} frame · {exhibit.reported}
                        </span>
                      </div>

                      <Link
                        href={`/architectures/${exhibit.slug}/`}
                        className="plate-card__image-link"
                        aria-label={`Read the plaque note for ${exhibit.name}`}
                        tabIndex={-1}
                        prefetch={false}
                      >
                        <img
                          src={withBasePath(exhibit.poster)}
                          alt={`The empty gilded frame of ${exhibit.name}, “${exhibit.sculpture}”, on the lavender wall under a lit brass picture lamp.`}
                          className="plate-card__image"
                          width={1000}
                          height={1250}
                        />
                        <span className="plate-card__glow" aria-hidden="true" />
                      </Link>

                      <div className="plate-card__visual-bottom">
                        <span className="plate-card__caption">“{exhibit.sculpture}”</span>
                        <span className="plate-card__scale">
                          Fig. {exhibit.plate} — empty frame
                        </span>
                      </div>
                    </div>

                    <div className="plate-card__body">
                      <div className="plate-card__meta">
                        <span>{exhibit.maker}</span>
                        <span>{exhibit.year}</span>
                      </div>

                      <h3 className="plate-card__title">
                        <Link
                          href={`/architectures/${exhibit.slug}/`}
                          prefetch={false}
                          aria-label={`${exhibit.name} — “${exhibit.sculpture}”`}
                        >
                          {exhibit.name}
                          <span className="plate-card__suffix">{exhibit.sculpture}</span>
                        </Link>
                      </h3>

                      <p className="plate-card__family">
                        {exhibit.room} — {exhibit.medium}
                      </p>

                      <p className="plate-card__dek">{exhibit.dek}</p>

                      <p className="plate-card__note">
                        {exhibit.incident} — the rest of this entry is redacted.
                      </p>

                      <dl className="plate-card__stats">
                        <div className="plate-card__stat">
                          <dt>Status</dt>
                          <dd>{exhibit.statusLabel}</dd>
                        </div>
                        <div className="plate-card__stat">
                          <dt>Incident</dt>
                          <dd>{exhibit.incident.replace("INCIDENT ", "")}</dd>
                        </div>
                        <div className="plate-card__stat">
                          <dt>Reported</dt>
                          <dd>29 Dec 2026</dd>
                        </div>
                        <div className="plate-card__stat">
                          <dt>Frame</dt>
                          <dd>{exhibit.tilted ? "2° off true" : "Left lit"}</dd>
                        </div>
                      </dl>

                      <Link
                        href={`/architectures/${exhibit.slug}/`}
                        className="button-line"
                        prefetch={false}
                      >
                        <span className="button-line__label">Read the plaque note</span>
                        <span className="button-line__meta">
                          Empty frame · Press E for the redacted report
                        </span>
                        <span className="button-line__arrow" aria-hidden="true">
                          →
                        </span>
                      </Link>
                    </div>
                  </article>
                ))}
              </>
            ) : null}
          </div>
        </section>

        {forthcomingCount > 0 ? (
          <section id="easel" className="section easel" aria-labelledby="easel-title">
            <div className="container">
              <div className="easel__head">
                <div>
                  <p className="eyebrow">
                    <span className="eyebrow__index">II</span>
                    <span className="eyebrow__rule" aria-hidden="true" />
                    On the easel
                  </p>
                  <h2 id="easel-title" className="section-title easel__title">
                    What enters <em>next.</em>
                  </h2>
                </div>
                <p className="easel__note">
                  Each plate takes its time. These are the architectures currently being read,
                  measured and drawn.
                </p>
              </div>

              <ol className="easel-list">
                {forthcoming.map((item) => (
                  <li className="easel-row" key={item.plate}>
                    <span className="easel-row__plate">F.{item.plate}</span>
                    <div className="easel-row__name">
                      <h3>{item.name}</h3>
                      <span>{item.family}</span>
                    </div>
                    <p className="easel-row__desc">{item.description}</p>
                    <span
                      className={`easel-row__status${item.status === "In research" ? " easel-row__status--research" : ""}`}
                    >
                      <span className="status-dot status-dot--quiet" aria-hidden="true" />
                      {item.status}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        ) : null}

        <section id="method" className="section method" aria-labelledby="method-title">
          <div className="container">
            <div className="method__grid">
              <div className="method__statement">
                <p className="eyebrow">
                  <span className="eyebrow__index">{forthcomingCount > 0 ? "III" : "II"}</span>
                  <span className="eyebrow__rule" aria-hidden="true" />
                  A way of looking
                </p>
                <h2 id="method-title" className="section-title method__title">
                  The best way to understand a machine is to <em>walk around it.</em>
                </h2>
                <p className="method__body">
                  Architecture diagrams flatten a model into boxes and arrows. A model is really a
                  shape: depth, recurrence, branches, memory. Making that shape into an object gives
                  intuition somewhere to stand.
                </p>
              </div>

              <ol className="method__steps">
                {methodSteps.map((step) => (
                  <li className="method-step" key={step.number}>
                    <span className="method-step__number">{step.number}</span>
                    <div>
                      <h3 className="method-step__title">{step.title}</h3>
                      <p className="method-step__body">{step.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
