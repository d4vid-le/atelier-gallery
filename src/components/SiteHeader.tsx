import Link from "next/link";
import type { ReactNode } from "react";

type HeaderLink = {
  label: string;
  href: string;
};

type SiteHeaderProps = {
  links: HeaderLink[];
  crumb?: ReactNode;
  volume?: string;
};

export function SiteHeader({ links, crumb, volume = "Vol. I — 2026" }: SiteHeaderProps) {
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link href="/" className="wordmark" aria-label="Atelier Gallery — home">
          <span className="wordmark__name">Atelier</span>
          <span className="wordmark__sub">Gallery</span>
        </Link>

        {crumb ? <div className="site-header__crumb">{crumb}</div> : null}

        <nav className="site-nav" aria-label="Primary">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="site-nav__link">
              {link.label}
            </Link>
          ))}
        </nav>

        {volume ? <span className="site-header__volume">{volume}</span> : null}
      </div>
    </header>
  );
}
