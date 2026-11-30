import essayData from "~/content/essay.json";
import type { Chapter, Essay } from "~/content/types";

export const essay = essayData as Essay;

export const SITE = {
  title: "On the Cambrian Explosion",
  /** The title in every page's metadata (the browser tab and link previews), the same on all. */
  metaTitle: "On the Cambrian Explosion",
  tagline: "Notes on a new era of robotics",
  subtitle:
    "Notes on a new era of robotics, and a student lab to help bring it about",
  author: "Mark Music",
  date: "November 2026",
  pdf: "/Cambrian.pdf",
  description:
    "Robotics is nearing its Cambrian explosion. An essay by Mark Music on why, and on Cambrian, a student-run robotics lab at Stanford to help bring it about.",
};

export function chapterHref(chapter: Chapter): string {
  return chapter.slug ? `/${chapter.slug}` : "/";
}

/**
 * A link to a chapter's title rather than its top, so it opens scrolled past the masthead, the title
 * just below the header at the top of the window (each page's h1 is #title).
 */
export function chapterStartHref(chapter: Chapter): string {
  return `${chapterHref(chapter)}#title`;
}

/** A heading without its label: "IIa. Unexplored end-effectors…" → "Unexplored end-effectors…". */
export function unlabeled(text: string): string {
  return text.replace(/^[IVX]+[a-z]?\.\s+/, "");
}

export type NavItem = {
  key: string;
  href: string;
  num: string;
  label: string;
  /** The color its contour lines burst into when it is pointed at. */
  color: string;
};

/** The color every entry's contour lines burst into: a dark brown, from the lines' Cambrian palette. */
const BURST = "#7a5a3a";

/**
 * The masthead's contents, numbered as on anthropic.com's model pages: each chapter in turn, then
 * the PDF. Titles go without their labels. The pages open at their titles, all
 * but the introduction, which opens at the top.
 */
export const NAV: NavItem[] = (() => {
  const items = [
    ...essay.chapters.map((ch) => ({
      key: ch.slug,
      // The introduction opens at the top, under the masthead; the other chapters at their titles.
      href: ch.slug ? chapterStartHref(ch) : chapterHref(ch),
      label: ch.slug ? unlabeled(ch.title) : ch.label,
    })),
    { key: "pdf", href: SITE.pdf, label: "Full essay as PDF" },
  ];
  return items.map((item, i) => ({
    ...item,
    num: `${i + 1}`,
    color: BURST,
  }));
})();
