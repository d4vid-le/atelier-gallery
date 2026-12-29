import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "@/styles/tokens.css";
import "@/styles/base.css";

const display = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});

const sans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  display: "swap",
});

const mono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Atelier Gallery — Machine architectures, made visible",
    template: "%s — Atelier Gallery",
  },
  description:
    "A growing museum of machine architectures, rebuilt as three-dimensional objects you can turn over, open, and read. Plate 01: Qwen 4.",
  applicationName: "Atelier Gallery",
  openGraph: {
    title: "Atelier Gallery — Machine architectures, made visible",
    description:
      "A growing museum of machine architectures, rebuilt as three-dimensional objects you can turn over, open, and read.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#070809",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${display.variable} ${sans.variable} ${mono.variable}`}
    >
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
