"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { withBasePath } from "@/lib/basePath";
import "@/styles/museum-handoff.css";

/**
 * The museum gate. Opening `/` hands the visitor straight to the walkable Unreal Engine
 * museum at /gallery/index.html. It must be a top-level navigation (not an iframe): the
 * Wasm build runs on threads and needs cross-origin isolation, which the gallery page's
 * service worker injects for itself only when it is the top-level document.
 */
export function MuseumHandoff() {
  const galleryUrl = withBasePath("/gallery/index.html");
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    setSlow(false);
    const timer = window.setTimeout(() => setSlow(true), 6500);
    let cancelled = false;
    // Leave the gate as soon as the museum page can take over.
    const enter = () => {
      if (!cancelled) window.location.replace(galleryUrl);
    };
    enter();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [galleryUrl]);

  return (
    <main className="museum-gate" aria-label="Atelier Gallery — walkable museum">
      <meta httpEquiv="refresh" content={`0; url=${galleryUrl}`} />
      <div className="museum-gate__inner">
        <p className="museum-gate__mark">
          <span className="museum-gate__wordmark">Atelier</span>
          <span className="museum-gate__sub">Gallery</span>
        </p>
        <p className="museum-gate__eyebrow">The walkable museum · Vol. I</p>
        <h1 className="museum-gate__title">
          Entering the <em>museum.</em>
        </h1>
        <p className="museum-gate__note">
          Six rooms, six plates. Walk with <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd>,
          look with the mouse, and aim at a painting to step into its exhibit.
        </p>
        <p className="museum-gate__status" role="status" aria-live="polite">
          <span className="museum-gate__pulse" aria-hidden="true" />
          {slow ? "Still loading the museum — the first visit downloads the gallery." : "Unlocking the doors…"}
        </p>
        <div className="museum-gate__actions">
          <a className="museum-gate__enter" href={galleryUrl}>
            Enter the museum <span aria-hidden="true">→</span>
          </a>
          <Link className="museum-gate__catalogue" href="/catalogue/">
            Browse the catalogue instead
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
