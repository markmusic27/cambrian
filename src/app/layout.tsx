import "katex/dist/katex.min.css";
import "~/styles/globals.css";

import { type Metadata, type Viewport } from "next";
import localFont from "next/font/local";

import { SITE } from "~/lib/site";

// Benne, the face of the PDF (whitepaper/fonts) and of situational-awareness.ai, sets everything.
// It has only a regular weight, as in the PDF.
const benne = localFont({
  src: "../fonts/Benne-Regular.ttf",
  weight: "400",
  style: "normal",
  display: "swap",
  variable: "--font-benne",
});

// Every page shares this title; no page sets its own.
export const metadata: Metadata = {
  title: SITE.metaTitle,
  description: SITE.description,
  authors: [{ name: SITE.author }],
  openGraph: {
    title: SITE.metaTitle,
    description: SITE.description,
    type: "article",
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
      className={`${benne.variable} scroll-smooth`}
      data-scroll-behavior="smooth"
    >
      <body>{children}</body>
    </html>
  );
}
