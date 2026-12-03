import essayData from "~/content/essay.json";
import type { Block, Chapter, Essay, Inline } from "~/content/types";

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
  /** The link preview's description, and the page's meta description. */
  description: "Notes on a new era of robotics",
  /** Where the site lives, so the link preview's image has a full address. */
  url: "https://cambrianresearch.org",
};

/**
 * The website's own closing section, after the last chapter (Early directions): how to get in touch,
 * as the previous site put it. It is not part of the paper, so it lives here rather than in the
 * LaTeX.
 */
export const CONTACT_AFTER = "early-directions";
export const CONTACT: Block[] = [
  { t: "h2", id: "contact", c: ["Contact"] },
  {
    t: "p",
    c: [
      "If you have a bet you want to test and Cambrian sounds appealing to you, we’d like to hear from you, whether or not you’re at Stanford or in a lab. Labs and companies interested in sponsoring research or learning more about what we’re up to are welcome too.",
    ],
  },
  {
    t: "p",
    c: [
      "Email us at ",
      {
        t: "a",
        href: "mailto:mmusic@stanford.edu",
        c: ["mmusic@stanford.edu"],
      },
      ".",
    ],
  },
];

export function chapterHref(chapter: Chapter): string {
  return chapter.slug ? `/${chapter.slug}` : "/";
}

/**
 * A link to a chapter's title rather than its top, so it opens scrolled past the masthead, the title
 * just below the top of the window (each page's h1 is #title).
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
  /** A subsection, listed under its chapter, a touch smaller and in a lighter gray. */
  sub?: boolean;
};

/**
 * The color every entry's contour lines burst into: a dark gray. Now and then a line or two of a
 * burst flashes in the links' hover blue instead (CONTOURS.burst.accent).
 */
const BURST = "#454545";

/** Shorter titles for the contents than the subsections' headings, by heading id. */
const SHORT: Record<string, string> = {
  "tool-use": "Unexplored end-effectors and tool use",
  "real-time-rl": "Real-time RL for frontier models",
  "multi-robot-collaboration": "Multi-robot collaboration",
};

/** Subsections left out of the contents, by heading id. */
const UNLISTED = new Set([
  "on-academia",
  "on-industry",
  "tool-use",
  "real-time-rl",
  "multi-robot-collaboration",
]);

/** A heading's text, without its markup. */
function plain(nodes: Inline[]): string {
  return nodes
    .map((n) =>
      typeof n === "string" ? n : "c" in n ? plain(n.c) : "",
    )
    .join("");
}

/**
 * The masthead's contents, numbered as on anthropic.com's model pages: each chapter in turn, with
 * its subsections under it (3.1, 3.2, …; UNLISTED leaves some out), then the PDF. Titles go without their labels. A chapter
 * opens in place: the masthead and contents stay where they are and the chapter below changes
 * (Masthead's chapter links don't scroll). A subsection's link opens its chapter at its heading.
 */
export const NAV: NavItem[] = (() => {
  const items: NavItem[] = [];
  essay.chapters.forEach((ch, i) => {
    const num = `${i + 1}`;
    items.push({
      key: ch.slug,
      href: chapterHref(ch),
      num,
      label: ch.slug ? unlabeled(ch.title) : ch.label,
      color: BURST,
    });
    let j = 0;
    for (const b of ch.blocks) {
      if (b.t !== "h2" || UNLISTED.has(b.id)) continue;
      j += 1;
      items.push({
        key: `${ch.slug}#${b.id}`,
        href: `${chapterHref(ch)}#${b.id}`,
        num: `${num}.${j}`,
        label: SHORT[b.id] ?? plain(b.c),
        color: BURST,
        sub: true,
      });
    }
  });
  items.push({
    key: "pdf",
    href: SITE.pdf,
    num: `${essay.chapters.length + 1}`,
    label: "Full essay as PDF",
    color: BURST,
  });
  return items;
})();
