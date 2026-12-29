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

  // Top-level navigation bridge. The Unreal canvas posts
  //   { type: "atelier-open", url: "<basePath>/architectures/<slug>/" }
  // to window.parent. Only the embedded gallery frame may trigger it, only on this origin,
  // and only for an allow-listed architecture URL without dot segments or control characters.
  // Navigation happens in THIS (top) window, so the URL bar, share link and Back button stay right.
  useEffect(() => {
    const architectureBase = withBasePath("/architectures/");
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (!frameRef.current || event.source !== frameRef.current.contentWindow) return;
      const data = event.data;
      if (!data || data.type !== "atelier-open" || typeof data.url !== "string") return;
      const raw: string = data.url;
      if (!raw.startsWith("/") || raw.startsWith("//")) return;
      if (raw.includes("\\") || raw.includes("..")) return;
      if (/[\u0000-\u001f\u007f]/.test(raw)) return;
      let resolved: URL;
      try {
        resolved = new URL(raw, window.location.origin);
      } catch {
        return;
      }
      if (resolved.origin !== window.location.origin) return;
      if (!resolved.pathname.startsWith(architectureBase)) return;
      // Allow-list the path below /architectures/ (slugs, slash, hyphen, dot, digits, letters).
      // Percent-encoded traversal (%2e%2e, %2f, %5c) and other characters are rejected.
      const rest = resolved.pathname.slice(architectureBase.length);
      if (!/^[A-Za-z0-9._/-]+$/.test(rest)) return;
      window.location.assign(resolved.pathname + resolved.search + resolved.hash);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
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
