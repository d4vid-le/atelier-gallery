import Link from "next/link";
import { forthcoming } from "@/content/gallery";
import type { ExhibitContent } from "@/content/types";

export function ExhibitNotes({ content }: { content: ExhibitContent }) {
  const { formula, ideas, chart, specs, sources } = content;
  const nextUp = forthcoming[0];

  return (
    <section id="notes" className="notes container" aria-labelledby="notes-title">
      <div className="notes__intro">
        <div>
          <p className="eyebrow">
            <span className="eyebrow__index">The reading room</span>
            <span className="eyebrow__rule" aria-hidden="true" />
            After the tour
          </p>
          <h2 id="notes-title" className="section-title notes__title">
            The architecture, <em>in brief.</em>
          </h2>
        </div>
        <p className="notes__lead">{content.lead}</p>
      </div>

      <div className="formula">
        <span className="formula__label">{formula.label}</span>
        <p className="formula__expr">
          {formula.segments.map((segment, index) => {
            const tone = segment.tone ?? "plain";
            const className =
              tone === "group-a"
                ? "formula__group formula__group--a"
                : tone === "group-b"
                  ? "formula__group formula__group--b"
                  : tone === "num"
                    ? "formula__num"
                    : tone === "op"
                      ? "formula__op"
                      : "formula__plain";
            return (
              <span key={`${segment.text}-${index}`} className={className}>
                {segment.text}
              </span>
            );
          })}
        </p>
        <p className="formula__foot">{formula.foot}</p>
      </div>

      <div className="ideas">
        {ideas.map((idea) => (
          <article className="idea" key={idea.number}>
            <span className="idea__number">{idea.number}</span>
            <h3 className="idea__title">{idea.title}</h3>
            <p className="idea__body">{idea.body}</p>
          </article>
        ))}
      </div>

      <aside className="truth" aria-label="Truth versus metaphor">
        <div className="truth__col">
          <span className="truth__label">Literal</span>
          <p>{content.truth.literal}</p>
        </div>
        <div className="truth__col">
          <span className="truth__label truth__label--metaphor">Sculptural</span>
          <p>{content.truth.metaphor}</p>
        </div>
      </aside>

      <section className="notes-block params" aria-labelledby="params-title">
        <div className="notes-block__head">
          <p className="eyebrow">
            <span className="eyebrow__index">{chart.index}</span>
            <span className="eyebrow__rule" aria-hidden="true" />
            {chart.eyebrow}
          </p>
          <h3 id="params-title" className="notes-block__title">
            {chart.heading}
          </h3>
        </div>

        <div className={`params__chart params__chart--${chart.kind}`}>
          {chart.kind === "share" ? (
            <>
              <div className="param-bar" role="img" aria-label={chart.ariaLabel}>
                {chart.segments.map((segment) => (
                  <span
                    key={segment.label}
                    style={{
                      width: `${segment.share ?? 0}%`,
                      background: segment.color,
                    }}
                  />
                ))}
              </div>

              <ul className="param-legend">
                {chart.segments.map((segment) => (
                  <li key={segment.label}>
                    <span
                      className="param-legend__dot"
                      style={{ background: segment.color }}
                      aria-hidden="true"
                    />
                    <span className="param-legend__name">{segment.label}</span>
                    <span className="param-legend__value">{segment.value}</span>
                    <span className="param-legend__share">
                      {(segment.share ?? 0).toFixed(1)}%
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <div className="footprint" role="img" aria-label={chart.ariaLabel}>
              {chart.segments.map((segment) => (
                <div className="footprint__row" key={segment.label}>
                  <div className="footprint__head">
                    <span className="footprint__label">
                      <i
                        style={{ background: segment.color }}
                        aria-hidden="true"
                      />
                      {segment.label}
                    </span>
                    <span className="footprint__value">{segment.value}</span>
                    {segment.meta ? (
                      <span className="footprint__meta">{segment.meta}</span>
                    ) : null}
                  </div>
                  <div className="footprint__track" aria-hidden="true">
                    <span
                      className="footprint__fill"
                      style={{
                        width: `${(segment.ratio ?? 0) * 100}%`,
                        background: segment.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="params__notes">
          {chart.notes.map((note) => (
            <div key={note.label}>
              <span className="params__label">{note.label}</span>
              <p>{note.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="notes-block specs" aria-labelledby="specs-title">
        <div className="notes-block__head">
          <p className="eyebrow">
            <span className="eyebrow__index">02</span>
            <span className="eyebrow__rule" aria-hidden="true" />
            Specification
          </p>
          <h3 id="specs-title" className="notes-block__title">
            The model card, <em>unfolded.</em>
          </h3>
          <p className="notes-block__note">
            From official documentation, published configs and independent architecture notes.
            &ldquo;Active&rdquo; describes what one token touches, not FLOPs.
          </p>
        </div>

        <dl className="spec-list">
          {specs.map((spec) => (
            <div className="spec-row" key={spec.label}>
              <dt>{spec.label}</dt>
              <dd>
                <span>{spec.value}</span>
                {spec.note ? <small>{spec.note}</small> : null}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="notes-block sources" aria-labelledby="sources-title">
        <div className="notes-block__head">
          <p className="eyebrow">
            <span className="eyebrow__index">03</span>
            <span className="eyebrow__rule" aria-hidden="true" />
            Sources
          </p>
          <h3 id="sources-title" className="notes-block__title">
            Read the <em>primary material.</em>
          </h3>
        </div>

        <ol className="sources__list">
          {sources.map((source, index) => (
            <li key={source.href}>
              <span className="sources__num">{String(index + 1).padStart(2, "0")}</span>
              <a
                className="sources__link"
                href={source.href}
                target="_blank"
                rel="noreferrer noopener"
              >
                <span className="sources__label">
                  {source.label}
                  <span className="sources__arrow" aria-hidden="true">
                    ↗
                  </span>
                </span>
                {source.note ? <span className="sources__note">{source.note}</span> : null}
              </a>
            </li>
          ))}
        </ol>

        <p className="sources__disclaimer">{content.disclaimer}</p>
      </section>

      <div className="notes__outro">
        <Link href={`/?at=${content.exhibit.slug}`} className="notes__back">
          <span aria-hidden="true">←</span>
          Back to the museum
        </Link>
        {nextUp ? (
          <Link href="/catalogue/#easel" className="notes__next">
            <span>Next on the easel</span>
            <strong>{nextUp.name} — in preparation</strong>
          </Link>
        ) : null}
      </div>
    </section>
  );
}
