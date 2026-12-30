"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { withBasePath } from "@/lib/basePath";
import "@/styles/museum-handoff.css";

/**
 * The museum gate. Opening `/` shows a glass card for a beat, then hands the visitor straight to
 * the walkable Unreal Engine museum at /gallery/index.html. It must be a top-level navigation
 * (not an iframe): the Wasm build runs on threads and needs cross-origin isolation, which the
 * gallery page's service worker injects for itself only when it is the top-level document.
 *
 * `/?at=<slug>` (the Museum links on exhibit pages) is forwarded to the stage so the museum can
 * put the visitor back in front of the plate they were just reading.
 */
export function MuseumHandoff() {
  const baseGalleryUrl = withBasePath("/gallery/index.html");
  const [galleryUrl, setGalleryUrl] = useState(baseGalleryUrl);
  const [slow, setSlow] = useState(false);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const at = params.get("at");
    // Slugs include dots (glm-5.4): allow the full slug alphabet the exhibits use.
    const dest = at && /^[a-z0-9._-]+$/i.test(at)
      ? `${baseGalleryUrl}?at=${encodeURIComponent(at)}`
      : baseGalleryUrl;
    setGalleryUrl(dest);

    // No WebGPU: stay on the gate and point at the catalogue, rather than dropping into a black stage.
    if (!("gpu" in navigator)) {
      setBlocked(true);
      return;
    }

    setSlow(false);
    const slowTimer = window.setTimeout(() => setSlow(true), 6500);
    let cancelled = false;
    const enter = () => {
      if (!cancelled) window.location.replace(dest);
    };
    // A short beat so the glass gate reads as a deliberate transition; honour reduced motion.
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const goTimer = window.setTimeout(enter, reduce ? 0 : 480);
    return () => {
      cancelled = true;
      window.clearTimeout(slowTimer);
      window.clearTimeout(goTimer);
    };
  }, [baseGalleryUrl]);

  return (
    <main className="museum-gate" aria-label="Atelier Gallery — walkable museum">
      <noscript>
        <meta httpEquiv="refresh" content={`1; url=${baseGalleryUrl}`} />
      </noscript>
      <div className="museum-gate__inner">
        <p className="museum-gate__mark">
          <span className="museum-gate__wordmark">Atelier</span>
          <span className="museum-gate__sub">Gallery</span>
        </p>
        <p className="museum-gate__eyebrow">The walkable museum · Vol. I</p>
        <h1 className="museum-gate__title">
          {blocked ? (
            <>
              The museum needs <em>WebGPU.</em>
            </>
          ) : (
            <>
              Entering the <em>museum.</em>
            </>
          )}
        </h1>
        <p className="museum-gate__note">
          Six plates across two courts and two rooms. Walk with <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd>{" "}
          <kbd>D</kbd>, hold the scroll-wheel button (or right / left) and drag to look around, and
          aim at a painting to step into its exhibit.
        </p>
        <p className="museum-gate__status" role="status" aria-live="polite">
          <span className="museum-gate__pulse" aria-hidden="true" style={blocked ? { display: "none" } : undefined} />
          {blocked
            ? "This browser does not offer WebGPU, so the walkable gallery cannot start here."
            : slow
              ? "Still loading the museum — the first visit downloads the gallery."
              : "Unlocking the doors…"}
        </p>
        <div className="museum-gate__actions">
          {blocked ? null : (
            <a className="museum-gate__enter" href={galleryUrl}>
              Enter the museum <span aria-hidden="true">→</span>
            </a>
          )}
          <Link className="museum-gate__catalogue" href="/catalogue/">
            {blocked ? "Browse the catalogue — every plate as a page" : "Browse the catalogue instead"}
          </Link>
        </div>
        <p className="museum-gate__requirement">
          The museum runs in the browser on WebGPU (Chrome, Edge or Safari 26+ on desktop). On
          other browsers, the catalogue holds every plate as a page.
        </p>
      </div>
    </main>
  );
}
