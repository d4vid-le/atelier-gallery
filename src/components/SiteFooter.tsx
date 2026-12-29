import { withBasePath } from "@/lib/basePath";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__top">
          <div className="site-footer__mark">
            <span className="wordmark__name">Atelier</span>
            <span className="wordmark__sub">Gallery</span>
          </div>
          <p className="site-footer__line">
            A growing collection of machine architectures,
            <br />
            built to be <em>looked at closely.</em>
          </p>
        </div>
        <div className="site-footer__bottom">
          <span>Atelier Gallery · Volume I · 2026</span>
          <span>Turn it. Open it. Follow the signal.</span>
          <span>Sources cited on every plate</span>
          <a
            className="site-footer__license"
            href={withBasePath("/LICENSE.txt")}
            target="_blank"
            rel="noopener noreferrer"
          >
            Site license · MIT ↗
          </a>
        </div>
      </div>
    </footer>
  );
}
