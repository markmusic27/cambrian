/**
 * The essay as data. scripts/convert-tex.ts writes it to essay.json from the whitepaper's LaTeX,
 * and the components in src/components/essay render it.
 */

/** A run of text, or inline markup around more of it. */
export type Inline =
  | string
  | { t: "em"; c: Inline[] }
  | { t: "strong"; c: Inline[] }
  | { t: "a"; href: string; c: Inline[] }
  /** A sidenote: its number, and its text for the hover box. */
  | { t: "note"; n: number; c: Inline[] }
  /** Inline math, as LaTeX, which KaTeX typesets when the page renders. */
  | { t: "math"; tex: string }
  | { t: "br" };

export type Block =
  | { t: "p"; c: Inline[]; dropCap?: boolean }
  | { t: "h2"; id: string; c: Inline[] }
  | { t: "ol"; items: Block[][] }
  | { t: "aside"; title: Inline[]; c: Block[] }
  | {
      t: "figure";
      n: number;
      src: string;
      width: number;
      height: number;
      caption: Inline[];
    }
  | {
      t: "table";
      n: number;
      head: Inline[][];
      rows: Inline[][][];
      total: Inline[][];
      caption: Inline[];
    };

export type Note = { n: number; c: Inline[] };

/** A part of a chapter that the navigation links to directly, like IIa. */
export type Anchor = { id: string; label: string };

export type Chapter = {
  /** "" for the introduction. */
  slug: string;
  /** The label in the navigation, like "I. Bureaucracy, resources, and the bottom line". */
  label: string;
  title: string;
  blocks: Block[];
  notes: Note[];
  anchors: Anchor[];
};

export type Essay = { chapters: Chapter[] };
