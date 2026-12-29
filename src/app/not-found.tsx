import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

export default function NotFound() {
  return (
    <>
      <SiteHeader
        links={[
          { label: "Collection", href: "/#collection" },
          { label: "Method", href: "/#method" },
        ]}
      />
      <main id="main" className="not-found container">
        <p className="eyebrow">
          <span className="eyebrow__index">404</span>
          <span className="eyebrow__rule" aria-hidden="true" />
          Not on view
        </p>
        <h1 className="not-found__title">
          This wall is <em>empty.</em>
        </h1>
        <p className="not-found__text">
          The plate you were looking for has not been hung yet, or has moved to another room
          of the gallery.
        </p>
        <Link href="/" className="not-found__link">
          <span aria-hidden="true">←</span>
          Return to the collection
        </Link>
      </main>
    </>
  );
}
