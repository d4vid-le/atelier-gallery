"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import type { StolenExhibit } from "@/content/stolen";
import "@/styles/stolen.css";

/* The empty gilded frame: same moulding as the museum plates (crown rails, mid bed, pearl
   beading, corner bosses, side rosettes, top crest, bottom boss) and the engraved brass plaque,
   with the opening left transparent so the lit lavender plaster shows through. */
function EmptyFrameSvg({ exhibit }: { exhibit: StolenExhibit }) {
  const corners: [number, number][] = [
    [59.5, 73.5],
    [540.5, 73.5],
    [59.5, 660.5],
    [540.5, 660.5],
  ];
  return (
    <svg
      viewBox="0 0 600 800"
      role="img"
      aria-label={`The empty gilded frame of ${exhibit.name}, “${exhibit.sculpture}”, on the lavender wall — nothing inside.`}
    >
      <defs>
        <linearGradient id="ef-gold" x1="50" y1="64" x2="550" y2="672" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#f9ecc9" />
          <stop offset="0.16" stopColor="#e8c98a" />
          <stop offset="0.42" stopColor="#c69a55" />
          <stop offset="0.62" stopColor="#9b7239" />
          <stop offset="0.82" stopColor="#dcb97a" />
          <stop offset="1" stopColor="#8a6332" />
        </linearGradient>
        <linearGradient id="ef-gold2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f7e6bc" />
          <stop offset="0.55" stopColor="#c99d57" />
          <stop offset="1" stopColor="#8a6332" />
        </linearGradient>
        <radialGradient id="ef-sphere" cx="0.36" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#fff5d8" />
          <stop offset="0.55" stopColor="#e0bc7a" />
          <stop offset="1" stopColor="#8a6332" />
        </radialGradient>
        <linearGradient id="ef-brass" x1="195" y1="716" x2="405" y2="766" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#d9b979" />
          <stop offset="0.45" stopColor="#b58c4c" />
          <stop offset="1" stopColor="#8a6636" />
        </linearGradient>
      </defs>

      {/* inner edge shadow falling onto the bare wall inside the opening */}
      <rect x="69" y="83" width="462" height="568.5" fill="none" stroke="#140e1f" strokeOpacity="0.5" strokeWidth="5" />

      {/* the frame: a single ring (even-odd) so the wall stays visible through the opening */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M50 64h500v606.5H50Z M69 83h462v568.5H69Z"
        fill="url(#ef-gold)"
      />
      <rect x="51.3" y="65.3" width="497.4" height="603.9" rx="4" fill="none" stroke="#fff1cf" strokeOpacity="0.65" strokeWidth="1.6" />
      <rect x="53.2" y="67.2" width="493.6" height="600.1" rx="3.5" fill="none" stroke="#5b3e1b" strokeOpacity="0.55" strokeWidth="2" />
      <rect x="57.6" y="71.6" width="484.8" height="591.3" rx="2.6" fill="none" stroke="#87602f" strokeOpacity="0.85" strokeWidth="2.2" />
      <rect x="60.4" y="74.4" width="479.2" height="585.7" rx="2.2" fill="none" stroke="#f8e4b8" strokeOpacity="0.65" strokeWidth="1.4" />
      <rect x="65.4" y="79.4" width="469.2" height="575.7" rx="1.6" fill="none" stroke="#4a3115" strokeOpacity="0.7" strokeWidth="2.6" />

      {/* pearl beading round the inner lip */}
      <rect
        x="66.7"
        y="80.7"
        width="466.6"
        height="572.9"
        rx="2"
        fill="none"
        stroke="#33230f"
        strokeOpacity="0.55"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray="0.1 11.6"
      />
      <rect
        x="66.7"
        y="79.9"
        width="466.6"
        height="572.9"
        rx="2"
        fill="none"
        stroke="#f7e7c2"
        strokeWidth="3.7"
        strokeLinecap="round"
        strokeDasharray="0.1 11.6"
      />

      {/* corner bosses + brass cap bosses */}
      {corners.map(([cx, cy]) => (
        <g key={`${cx}-${cy}`}>
          <rect x={cx - 14} y={cy - 14} width="28" height="28" rx="4.5" fill="url(#ef-gold2)" stroke="#6b4a21" strokeWidth="1.6" />
          <rect x={cx - 7} y={cy - 7} width="14" height="14" rx="2" fill="none" stroke="#7c5729" strokeOpacity="0.8" strokeWidth="1.3" />
          <circle cx={cx} cy={cy} r="7" fill="url(#ef-sphere)" stroke="#6b4a21" strokeWidth="1.2" />
        </g>
      ))}

      {/* side rosettes */}
      {[59.5, 540.5].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="367" r="8.6" fill="url(#ef-gold2)" stroke="#6b4a21" strokeWidth="1.4" />
          <circle cx={cx} cy="367" r="4.2" fill="url(#ef-sphere)" stroke="#6b4a21" strokeWidth="0.9" />
        </g>
      ))}

      {/* top crest cartouche */}
      <rect x="264" y="46" width="72" height="31" rx="14" fill="url(#ef-gold2)" stroke="#6b4a21" strokeWidth="1.6" />
      <circle cx="276" cy="62" r="5.4" fill="url(#ef-gold2)" stroke="#6b4a21" strokeWidth="1" />
      <circle cx="324" cy="62" r="5.4" fill="url(#ef-gold2)" stroke="#6b4a21" strokeWidth="1" />
      <circle cx="300" cy="60" r="10" fill="url(#ef-sphere)" stroke="#6b4a21" strokeWidth="1.3" />

      {/* bottom boss */}
      <rect x="276" y="678" width="48" height="16" rx="7" fill="url(#ef-gold2)" stroke="#6b4a21" strokeWidth="1.5" />
      <circle cx="300" cy="686" r="6.6" fill="url(#ef-sphere)" stroke="#6b4a21" strokeWidth="1.1" />

      {/* engraved brass plaque */}
      <rect x="195" y="714" width="210" height="52" rx="4.5" fill="url(#ef-brass)" stroke="#5b4324" strokeWidth="1.8" />
      <rect x="198.5" y="717.5" width="203" height="45" rx="2.6" fill="none" stroke="#f1d9a4" strokeOpacity="0.4" strokeWidth="1" />
      <circle cx="207.5" cy="740" r="3.2" fill="url(#ef-sphere)" stroke="#5b4324" strokeWidth="0.8" />
      <circle cx="392.5" cy="740" r="3.2" fill="url(#ef-sphere)" stroke="#5b4324" strokeWidth="0.8" />
      <text
        x="300"
        y="734.5"
        textAnchor="middle"
        fill="#2b1e0f"
        style={{ fontFamily: "var(--font-mono), ui-monospace, monospace", fontWeight: 600, letterSpacing: "1.25px" }}
        fontSize="11.4"
      >
        {exhibit.plaqueLine1}
      </text>
      <text
        x="300"
        y="751"
        textAnchor="middle"
        fill="#332412"
        style={{ fontFamily: "var(--font-mono), ui-monospace, monospace", fontWeight: 500, letterSpacing: "1.05px" }}
        fontSize="9.4"
      >
        {exhibit.plaqueLine2}
      </text>
    </svg>
  );
}

function IncidentReport({
  exhibit,
  compact = false,
  onClose,
}: {
  exhibit: StolenExhibit;
  compact?: boolean;
  onClose?: () => void;
}) {
  return (
    <div className={compact ? "stolen-report-card stolen-report-card--flat" : "stolen-report-card"}>
      <div className="stolen-report-card__head">
        <span className="stolen-report-card__case">{exhibit.incident}</span>
        <span className="stolen-report-card__plate">
          Plate {exhibit.plate} — {exhibit.name}
        </span>
        {onClose ? (
          <button type="button" className="stolen-report-card__close" onClick={onClose} aria-label="Close report">
            ×
          </button>
        ) : null}
      </div>
      <dl className="stolen-report-card__rows">
        {exhibit.incidentRows.map((row) => (
          <div key={row.label} className="stolen-report-card__row">
            <dt>{row.label}</dt>
            <dd>
              {row.redacted ? (
                <span className="redacted" aria-label="Redacted">
                  {row.value}
                </span>
              ) : (
                row.value
              )}
            </dd>
          </div>
        ))}
      </dl>
      <p className="stolen-report-card__foot">
        The remainder of this report is withheld pending recovery of the architecture.
      </p>
    </div>
  );
}

export function StolenExhibit({ exhibit }: { exhibit: StolenExhibit }) {
  const [reportOpen, setReportOpen] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  const toggleReport = useCallback(() => setReportOpen((open) => !open), []);
  const closeReport = useCallback(() => setReportOpen(false), []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (event.key === "e" || event.key === "E") {
        event.preventDefault();
        setReportOpen((open) => !open);
      } else if (event.key === "Escape") {
        setReportOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    el.style.setProperty("--px", x.toFixed(3));
    el.style.setProperty("--py", y.toFixed(3));
  };

  const onPointerLeave = () => {
    const el = stageRef.current;
    if (!el) return;
    el.style.setProperty("--px", "0");
    el.style.setProperty("--py", "0");
  };

  return (
    <div
      className={`exhibit-page stolen-page${exhibit.tilted ? " stolen-page--tilted" : ""}`}
      data-scene="stolen"
      data-stolen={exhibit.slug}
      style={
        {
          "--accent": exhibit.accent,
          "--accent-soft": exhibit.accentSoft,
          "--formula-a": exhibit.accent,
          "--formula-b": exhibit.accentSoft,
        } as CSSProperties
      }
    >
      <main id="main">
        <article>
          <section id="stage" className="exhibit-stage" aria-label={`${exhibit.name} — the empty frame`}>
            <div
              className="hero-stage stolen-hero"
              ref={stageRef}
              onPointerMove={onPointerMove}
              onPointerLeave={onPointerLeave}
            >
              <div className="stolen-wall" aria-hidden="true">
                <span className="stolen-spot" />
                <div className="stolen-lamp">
                  <span className="stolen-lamp__stem" />
                  <span className="stolen-lamp__bar" />
                  <span className="stolen-lamp__lens" />
                </div>
                <div className="stolen-frame">
                  <EmptyFrameSvg exhibit={exhibit} />
                </div>
                <span className="stolen-wall__vignette" />
              </div>

              <div className="hero-top">
                <div className="hero-top__inner">
                  <div className="hero-brand">
                    <Link href="/" className="hero-wordmark" aria-label="Atelier Gallery — home">
                      <span className="hero-wordmark__name">Atelier</span>
                      <span className="hero-wordmark__sub">Gallery</span>
                    </Link>
                    <span className="hero-brand__rule" aria-hidden="true" />
                    <span className="hero-crumb">
                      <strong>Plate {exhibit.plate}</strong>
                      <span aria-hidden="true">/</span>
                      <span>{exhibit.name}</span>
                    </span>
                  </div>

                  <span className="hero-hint">
                    Move to look <i>·</i> Press <kbd>E</kbd> for the redacted report
                  </span>

                  <nav className="hero-nav" aria-label="Exhibit">
                    <Link href={`/?at=${exhibit.slug}`} className="hero-nav__link">
                      <span aria-hidden="true">←</span> Museum
                    </Link>
                    <Link href="/catalogue/" className="hero-nav__link">
                      Catalogue
                    </Link>
                    <a href="#exhibit-info" className="hero-nav__link">
                      The notes <span aria-hidden="true">↓</span>
                    </a>
                  </nav>
                </div>
              </div>

              <div className="hero-hud stolen-hud">
                <div className="hero-hud__inner">
                  <div className="stolen-hud__status">
                    <span className="stolen-hud__pulse" aria-hidden="true" />
                    <span>
                      <strong>Plate {exhibit.plate}</strong> / 08
                      <i aria-hidden="true">·</i>
                      {exhibit.statusLabel} — {exhibit.reported}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="stolen-hud__report"
                    onClick={toggleReport}
                    aria-expanded={reportOpen}
                    aria-controls="stolen-report"
                  >
                    <kbd>E</kbd>
                    <span>{reportOpen ? "Hide redacted report" : "Press E — redacted report"}</span>
                  </button>
                </div>
              </div>

              {reportOpen ? (
                <div id="stolen-report" className="stolen-report-layer">
                  <IncidentReport exhibit={exhibit} onClose={closeReport} />
                </div>
              ) : null}
            </div>
          </section>

          <header id="exhibit-info" className="exhibit-head container">
            <div className="exhibit-head__top">
              <span className="exhibit-head__meta exhibit-head__meta--left">The exhibit</span>
              <span className="exhibit-head__meta">
                {exhibit.maker} · {exhibit.year}
              </span>
            </div>

            <div className="exhibit-head__main">
              <div className="exhibit-head__title-wrap">
                <p className="eyebrow exhibit-head__eyebrow">
                  <span className="eyebrow__index">Plate {exhibit.plate}</span>
                  <span className="eyebrow__rule" aria-hidden="true" />
                  {exhibit.statusLabel} frame
                </p>
                <h1 className="exhibit-head__title">
                  {exhibit.name}
                  <span className="exhibit-head__suffix">“{exhibit.sculpture}”</span>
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

          <div className="stolen-notes">
            <div className="container">
              <section className="stolen-section" aria-labelledby="plaque-title">
                <p className="eyebrow">
                  <span className="eyebrow__index">I</span>
                  <span className="eyebrow__rule" aria-hidden="true" />
                  The plaque
                </p>
                <div className="stolen-plaque">
                  <div className="stolen-plaque__plate">
                    <span className="stolen-plaque__tag">{exhibit.statusLabel}</span>
                    <h2 id="plaque-title" className="stolen-plaque__title">
                      {exhibit.name} <em>— “{exhibit.sculpture}”</em>
                    </h2>
                    <p className="stolen-plaque__medium">
                      <span>Medium</span>
                      {exhibit.medium}
                    </p>
                    <p className="stolen-plaque__note">{exhibit.plaqueNote}</p>
                  </div>
                  <p className="stolen-plaque__aside">
                    <span className="mono">Atelier Gallery · {exhibit.maker}</span>
                    <span className="mono">
                      {exhibit.room} · Plate {exhibit.plate}
                    </span>
                  </p>
                </div>
              </section>

              <section className="stolen-section" aria-labelledby="report-title">
                <p className="eyebrow">
                  <span className="eyebrow__index">II</span>
                  <span className="eyebrow__rule" aria-hidden="true" />
                  {exhibit.incident} — press E
                </p>
                <div className="stolen-report-inline">
                  <div className="stolen-report-inline__copy">
                    <h2 id="report-title" className="stolen-section__title">
                      The redacted <em>report.</em>
                    </h2>
                    <p>
                      The curator&rsquo;s incident card is shown in the gallery when you aim at the
                      empty frame and press <kbd>E</kbd> — and again here. Most of it has been
                      struck through pending recovery.
                    </p>
                    <button type="button" className="button-line stolen-reopen" onClick={toggleReport}>
                      <span className="button-line__label">
                        {reportOpen ? "Report open above" : "Show the report above"}
                      </span>
                      <span className="button-line__meta">
                        or press <kbd>E</kbd>
                      </span>
                      <span className="button-line__arrow" aria-hidden="true">
                        ↑
                      </span>
                    </button>
                  </div>
                  <IncidentReport exhibit={exhibit} compact />
                </div>
              </section>

              <section className="stolen-section stolen-record" aria-labelledby="record-title">
                <p className="eyebrow">
                  <span className="eyebrow__index">III</span>
                  <span className="eyebrow__rule" aria-hidden="true" />
                  What is known
                </p>
                <div className="stolen-record__grid">
                  <h2 id="record-title" className="stolen-section__title">
                    The frame is a fiction. <em>The theft is on the record.</em>
                  </h2>
                  <div className="stolen-record__body">
                    <p>
                      On 24–25 December 2026, Google reported an intrusion into a standalone cloud
                      testing environment hosting Gemini models. An attacker exploited a
                      vulnerability involving an employee credential and obtained copies of code
                      from two models that had been released that autumn:{" "}
                      <strong>Gemini 4 Carbon</strong> (the most capable reasoning model in the
                      family, built for long-horizon coding, scientific reasoning and cybersecurity
                      defence) and <strong>Gemini 4 Hydrogen</strong> (a faster, lower-cost model
                      adapted from Carbon for everyday agentic work).
                    </p>
                    <p>
                      In its disclosure of 29 December 2026, Google said its security teams blocked
                      the attacker&rsquo;s access to the testing environment, that there were no
                      signs of model tampering, insider involvement, or unauthorised access to
                      customer, user or training data, and that it had seen no indication that other
                      models — including unreleased ones — were accessed. Google did not confirm
                      whether the model weights were among the stolen copies. The FBI is
                      investigating the breach.
                    </p>
                    <p>
                      The two empty frames — in the walkable museum and on this page — are the
                      gallery&rsquo;s own fiction, an homage to the frames left hanging in the
                      Isabella Stewart Gardner Museum after the 1990 theft: the work is gone, the
                      frame stays, the lamp stays on.
                    </p>
                    <ul className="stolen-sources">
                      <li>
                        <a
                          href="https://blog.google/innovation-and-ai/technology/safety-security/unauthorized-exfiltration-testing-environment/"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Google — Unauthorized exfiltration from a testing environment (29 Dec 2026)
                        </a>
                      </li>
                      <li>
                        <a
                          href="https://www.sec.gov/Archives/edgar/data/1652044/000165204426000091/goog-20261224.htm"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Alphabet — SEC Form 8-K (24 Dec 2026)
                        </a>
                      </li>
                      <li>
                        <a
                          href="https://www.bbc.co.uk/news/articles/cw3dd82971jgo"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          BBC News — Google says cutting-edge AI code stolen in Christmas hack (30 Dec 2026)
                        </a>
                      </li>
                      <li>
                        <a
                          href="https://www.gardnermuseum.org/blog/five-frames-left-behind"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Isabella Stewart Gardner Museum — The Five Frames Left Behind
                        </a>
                      </li>
                    </ul>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
