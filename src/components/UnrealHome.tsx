"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { withBasePath } from "@/lib/basePath";
import "@/styles/unreal-home.css";

/**
 * Homepage shell for the walkable Unreal museum.
 * The Unreal web export lives at public/gallery/index.html (same-origin iframe).
 * Paintings inside Unreal navigate to /architectures/<slug>/ pages; this shell only
 * provides the canvas, a loading veil and a small way back to the static catalogue.
 */
export function UnrealHome() {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 9000);
    return () => window.clearTimeout(timer);
  }, []);

  const gallerySrc = withBasePath("/gallery/index.html");

  return (
    <main className="unreal-home" aria-label="Atelier Gallery — walkable museum">
      <iframe
        ref={frameRef}
        className="unreal-home__frame"
        src={gallerySrc}
        title="Atelier Gallery — walkable museum"
        allow="fullscreen; autoplay; gamepad; pointer-lock; xr-spatial-tracking"
        onLoad={() => setLoaded(true)}
      />

      {!loaded ? (
        <div className="unreal-home__veil" role="status" aria-live="polite">
          <span className="unreal-home__veil-mark" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <p className="unreal-home__veil-label">Opening the gallery</p>
          <p className="unreal-home__veil-note">Six rooms · six plates · one walkable museum</p>
        </div>
      ) : null}

      <header className="unreal-home__chrome">
        <Link href="/" className="unreal-home__wordmark" aria-label="Atelier Gallery — home">
          <span>Atelier</span>
          <em>Gallery</em>
        </Link>
        <div className="unreal-home__actions">
          <span className="unreal-home__hint">Walk up to a painting to enter its exhibit</span>
          <Link href="/catalogue/" prefetch={false} className="unreal-home__catalogue">
            Catalogue <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </header>

      {slow && !loaded ? (
        <p className="unreal-home__slow" role="status">
          Still opening the 3D gallery. If it does not start,{" "}
          <Link href="/catalogue/" prefetch={false}>
            browse the catalogue
          </Link>
          .
        </p>
      ) : null}
    </main>
  );
}
