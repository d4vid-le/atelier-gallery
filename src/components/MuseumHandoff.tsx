"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { withBasePath } from "@/lib/basePath";
import "@/styles/museum-handoff.css";

/**
 * The museum door. `/` hands the visitor straight to the walkable Unreal Engine museum at
 * /gallery/index.html as a top-level navigation: the Wasm build runs on threads and needs
 * cross-origin isolation, which the stage's service worker injects for itself only when it is the
 * top-level document.
 *
 * This route paints no screen of its own — it redirects at once (forwarding `?at=<slug>` from the
 * exhibit pages' Museum links), so the stage's glass cover is the one and only loading screen.
 * The glass gate card below appears only when the browser has no WebGPU and the stage cannot run.
 */
export function MuseumHandoff() {
  const baseGalleryUrl = withBasePath("/gallery/index.html");
  const [blocked, setBlocked] = useState(false);
  const [stageUrl, setStageUrl] = useState(baseGalleryUrl);

  useEffect(() => {
    const at = new URLSearchParams(window.location.search).get("at");
    // Slugs include dots (glm-5.4): allow the full slug alphabet the exhibits use.
    const dest = at && /^[a-z0-9._-]+$/i.test(at)
      ? `${baseGalleryUrl}?at=${encodeURIComponent(at)}`
      : baseGalleryUrl;
    setStageUrl(dest);

    if (!("gpu" in navigator)) {
      setBlocked(true);
      return;
    }
    // No drawn beat: the stage's cover takes over immediately.
    window.location.replace(dest);
  }, [baseGalleryUrl]);

  if (!blocked) {
    // Passing through, or JavaScript is off: nothing but the dark the stage cover opens on.
    return (
      <main className="museum-gate museum-gate--passing" aria-label="Atelier Gallery — walkable museum">
        <noscript>
          <meta httpEquiv="refresh" content={`0; url=${baseGalleryUrl}`} />
          <p className="museum-gate__noscript">
            <a href={baseGalleryUrl}>Enter the museum</a>
          </p>
        </noscript>
      </main>
    );
  }

  return (
    <main className="museum-gate" aria-label="Atelier Gallery — walkable museum">
      <div className="museum-gate__inner">
        <p className="museum-gate__mark">
          <span className="museum-gate__wordmark">Atelier</span>
          <span className="museum-gate__sub">Gallery</span>
        </p>
        <p className="museum-gate__eyebrow">The walkable museum · Vol. I</p>
        <h1 className="museum-gate__title">
          The museum needs <em>WebGPU.</em>
        </h1>
        <p className="museum-gate__note">
          Six plates across two courts and two rooms. The walkable gallery runs in the browser on
          WebGPU (Chrome, Edge or Safari 26+ on desktop); the catalogue holds every plate as a page.
        </p>
        <p className="museum-gate__status" role="status" aria-live="polite">
          <span className="museum-gate__pulse" aria-hidden="true" style={{ display: "none" }} />
          This browser does not offer WebGPU, so the walkable gallery cannot start here.
        </p>
        <div className="museum-gate__actions">
          <Link className="museum-gate__catalogue" href="/catalogue/">
            Browse the catalogue — every plate as a page
          </Link>
        </div>
        <p className="museum-gate__requirement">
          A WebGPU browser is needed for the three-dimensional museum only. The exhibits themselves
          are ordinary pages and work here.
        </p>
      </div>
    </main>
  );
}
