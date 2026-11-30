import "katex/dist/katex.min.css";
import "~/styles/globals.css";

import { type Metadata, type Viewport } from "next";
import localFont from "next/font/local";

import { SITE } from "~/lib/site";

// Exposure sets everything: the text, the masthead and its contents, and the contour lines'
// characters. Only the math keeps KaTeX's own faces.
const exposure = localFont({
  src: [
    { path: "../fonts/Exposure-Regular.ttf", weight: "400", style: "normal" },
    { path: "../fonts/Exposure-Italic.ttf", weight: "400", style: "italic" },
    { path: "../fonts/Exposure-Bold.ttf", weight: "700", style: "normal" },
    {
      path: "../fonts/Exposure-BoldItalic.ttf",
      weight: "700",
      style: "italic",
    },
    // Heavy: the first, heavier cut of Exposure's bold, for the header at the top of the window.
    { path: "../fonts/Exposure-Heavy.ttf", weight: "900", style: "normal" },
    {
      path: "../fonts/Exposure-HeavyItalic.ttf",
      weight: "900",
      style: "italic",
    },
  ],
  display: "swap",
  variable: "--font-exposure",
});

// Every page shares this title; no page sets its own.
// The link preview's image is src/app/opengraph-image.png (and twitter-image.png), made from the
// /thumbnail page.
export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: SITE.metaTitle,
  description: SITE.description,
  applicationName: SITE.metaTitle,
  authors: [{ name: SITE.author }],
  openGraph: {
    title: SITE.metaTitle,
    siteName: SITE.metaTitle,
    description: SITE.description,
    url: "/",
    type: "article",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE.metaTitle,
    description: SITE.description,
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "only light",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${exposure.variable} scroll-smooth`}
      data-scroll-behavior="smooth"
    >
      <body>{children}</body>
    </html>
  );
}
