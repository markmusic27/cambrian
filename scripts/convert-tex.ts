/**
 * Converts the whitepaper's LaTeX (../whitepaper/Cambrian.tex) into src/content/essay.json, which
 * the site renders, and copies in the figures, the PDF and the fonts. The LaTeX stays the only copy
 * of the text, so after editing the paper run:
 *
 *     npm run content
 *
 * It understands only the LaTeX this paper uses: sections, subsections, sidenotes (\sn), links,
 * italics and bold, the enumerate list, asides, figures, the budget table and inline math (kept as
 * LaTeX, for KaTeX). A command it does not know stops it, so nothing is silently dropped.
 */

import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import katex from "katex";

import type {
  Anchor,
  Block,
  Chapter,
  Essay,
  Inline,
  Note,
} from "../src/content/types.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PAPER = path.resolve(ROOT, "../whitepaper");

class TexError extends Error {}

// ---------------------------------------------------------------------------------------------
// Inline LaTeX
// ---------------------------------------------------------------------------------------------

/** Reads the balanced group that opens at s[i]. Returns its inner text and the index after it. */
function readGroup(
  s: string,
  i: number,
  open = "{",
  close = "}",
): [string, number] {
  if (s[i] !== open)
    throw new TexError(`expected ${open} at: ${s.slice(i, i + 60)}`);
  let depth = 0;
  for (let j = i; j < s.length; j++) {
    const c = s[j];
    if (c === "\\") {
      j++;
      continue;
    }
    if (c === open) depth++;
    else if (c === close && --depth === 0) return [s.slice(i + 1, j), j + 1];
  }
  throw new TexError(`unbalanced group at: ${s.slice(i, i + 60)}`);
}

/**
 * Inline math stays LaTeX, which KaTeX typesets when the page renders. It is checked here, so a
 * formula KaTeX cannot read stops the conversion rather than the site's build.
 */
function math(tex: string): Inline {
  try {
    katex.renderToString(tex, { throwOnError: true });
  } catch (e) {
    throw new TexError(
      `KaTeX cannot read the formula ${tex}: ${(e as Error).message}`,
    );
  }
  return { t: "math", tex: tex.trim() };
}

type Ctx = {
  /** The notes of the chapter being converted. */
  notes: Note[];
  /** Notes are numbered through the whole essay, as in the PDF. */
  count: { n: number };
  links: Record<string, string>;
};

/** Commands that only matter on paper. */
const DROP_WITH_ARG = new Set([
  "label",
  "enlargethispage",
  "refstepcounter",
  "vspace",
  "hspace",
  "pageref",
]);
const DROP_BARE = new Set([
  "phantomsection",
  "noindent",
  "par",
  "leavevmode",
  "normalfont",
  "selectfont",
  "raggedright",
  "bfseries",
  "itshape",
]);

function inline(s: string, ctx: Ctx): Inline[] {
  const out: Inline[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i]!;
    if (c === "\\") {
      const next = s[i + 1];
      if (next !== undefined && !/[a-zA-Z]/.test(next)) {
        i += 2;
        if ("%$&_#{}".includes(next)) out.push(next);
        else if (next === " ") out.push(" ");
        else if (next === ",") out.push(" ");
        else if (next === "\\") {
          if (s[i] === "[") i = readGroup(s, i, "[", "]")[1];
          out.push({ t: "br" });
        } else throw new TexError(`unknown escape \\${next}`);
        continue;
      }
      const m = /^\\([a-zA-Z]+)\*?/.exec(s.slice(i))!;
      const name = m[1]!;
      i += m[0].length;
      let body: string, text: string;
      switch (name) {
        case "sn": {
          [body, i] = readGroup(s, i);
          const n = ++ctx.count.n;
          const note = trim(inline(body, ctx));
          ctx.notes.push({ n, c: note });
          out.push({ t: "note", n, c: note });
          break;
        }
        case "href":
          [body, i] = readGroup(s, i);
          [text, i] = readGroup(s, i);
          out.push({ t: "a", href: body, c: inline(text, ctx) });
          break;
        case "hyperref": {
          [body, i] = readGroup(s, i, "[", "]");
          [text, i] = readGroup(s, i);
          const href = ctx.links[body];
          if (!href) throw new TexError(`no page for \\hyperref[${body}]`);
          out.push({ t: "a", href, c: inline(text, ctx) });
          break;
        }
        case "textit":
        case "emph":
          [body, i] = readGroup(s, i);
          out.push({ t: "em", c: inline(body, ctx) });
          break;
        case "textbf":
          [body, i] = readGroup(s, i);
          out.push({ t: "strong", c: inline(body, ctx) });
          break;
        default:
          if (DROP_WITH_ARG.has(name)) i = readGroup(s, i)[1];
          else if (!DROP_BARE.has(name)) {
            throw new TexError(
              `unknown command \\${name} near: ${s.slice(Math.max(0, i - 40), i + 40)}`,
            );
          }
      }
      continue;
    }
    if (c === "$") {
      const j = s.indexOf("$", i + 1);
      out.push(math(s.slice(i + 1, j)));
      i = j + 1;
      continue;
    }
    if (c === "~") out.push(" ");
    else if (c === "\n") out.push(" ");
    else if (c !== "{" && c !== "}") out.push(c);
    i++;
  }
  return merge(out);
}

/** Joins neighbouring strings and collapses runs of spaces (but not the special ones). */
function merge(nodes: Inline[]): Inline[] {
  const out: Inline[] = [];
  for (const node of nodes) {
    const last = out[out.length - 1];
    if (typeof node === "string" && typeof last === "string")
      out[out.length - 1] = last + node;
    else out.push(node);
  }
  return out.map((n) =>
    typeof n === "string" ? n.replace(/[ \t\n]+/g, " ") : n,
  );
}

/** Trims the spaces at either end of a run of inline content. */
function trim(nodes: Inline[]): Inline[] {
  const out = [...nodes];
  if (typeof out[0] === "string") out[0] = out[0].trimStart();
  const k = out.length - 1;
  if (typeof out[k] === "string") out[k] = out[k].trimEnd();
  return out.filter((n) => n !== "");
}

// ---------------------------------------------------------------------------------------------
// Blocks
// ---------------------------------------------------------------------------------------------

const counters = { fig: 0, tab: 0 };

function stripComments(tex: string): string {
  return tex
    .split("\n")
    .map((line) => line.replace(/(?<!\\)%.*$/, ""))
    .join("\n");
}

/** Finds \begin{name} at or after start: [begin index, body start, index after \end{name}]. */
function findEnv(
  s: string,
  name: string,
  start: number,
): [number, number, number] | null {
  const b = s.indexOf(`\\begin{${name}}`, start);
  if (b < 0) return null;
  const pat = new RegExp(`\\\\(begin|end)\\{${name}\\}`, "g");
  pat.lastIndex = b;
  let depth = 0;
  for (let m = pat.exec(s); m; m = pat.exec(s)) {
    depth += m[1] === "begin" ? 1 : -1;
    if (depth === 0)
      return [b, b + `\\begin{${name}}`.length, m.index + m[0].length];
  }
  throw new TexError(`unclosed environment ${name}`);
}

function paragraphs(s: string, ctx: Ctx): Block[] {
  const out: Block[] = [];
  for (let para of s.split(/\n\s*\n/)) {
    para = para.trim();
    if (!para) continue;
    // \lettrine[...]{F}{or}: the paper's three-line initial.
    const m = /^\\lettrine(\[[^\]]*\])?\{(.)\}\{([^}]*)\}/.exec(para);
    if (m) para = m[2]! + m[3]! + para.slice(m[0].length);
    const c = trim(inline(para, ctx));
    if (c.length) out.push(m ? { t: "p", c, dropCap: true } : { t: "p", c });
  }
  return out;
}

function pngSize(file: string): [number, number] {
  const buf = readFileSync(file);
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}

function caption(body: string, label: string, ctx: Ctx): Inline[] {
  const re = new RegExp(
    `\\\\textit\\{${label} \\\\the\\w+\\.\\}\\\\hspace\\{[^}]*\\}([\\s\\S]*)\\\\par\\}`,
  );
  const m = re.exec(body);
  if (!m) throw new TexError(`no caption for a ${label.toLowerCase()}`);
  return trim(inline(m[1]!, ctx));
}

function figure(body: string, ctx: Ctx): Block {
  const img = /\\includegraphics(\[[^\]]*\])?\{([^}]*)\}/.exec(body)![2]!;
  const [width, height] = pngSize(path.join(PAPER, img));
  return {
    t: "figure",
    n: ++counters.fig,
    src: `/figures/${path.basename(img)}`,
    width,
    height,
    caption: caption(body, "Figure", ctx),
  };
}

function table(body: string, ctx: Ctx): Block {
  const tab = /\\begin\{tabularx\}.*\n([\s\S]*?)\\end\{tabularx\}/.exec(
    body,
  )![1]!;
  const rows = tab
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.endsWith("\\\\"))
    .map((line) =>
      line
        .slice(0, -2)
        .split("&")
        .map((cell) => cell.trim()),
    );
  const cells = (row: string[]) =>
    row.map((cell) =>
      trim(inline(cell.replace(/^\\colhead\{(.*)\}$/, "$1"), ctx)),
    );
  const [head, ...data] = rows;
  const total = data.pop()!;
  return {
    t: "table",
    n: ++counters.tab,
    head: cells(head!),
    rows: data.map(cells),
    total: cells(total),
    caption: caption(body, "Table", ctx),
  };
}

function blocks(s: string, ctx: Ctx): Block[] {
  const out: Block[] = [];
  let pos = 0;
  for (;;) {
    const found = (["enumerate", "aside", "figure", "table"] as const)
      .map((env) => ({ env, at: findEnv(s, env, pos) }))
      .filter(
        (
          f,
        ): f is {
          env: "enumerate" | "aside" | "figure" | "table";
          at: [number, number, number];
        } => f.at !== null,
      )
      .sort((a, b) => a.at[0] - b.at[0]);
    const first = found[0];
    if (!first) return [...out, ...paragraphs(s.slice(pos), ctx)];
    const {
      env,
      at: [b, bodyStart, end],
    } = first;
    out.push(...paragraphs(s.slice(pos, b), ctx));
    let body = s.slice(bodyStart, end - `\\end{${env}}`.length);
    if (env === "enumerate") {
      if (body.trimStart().startsWith("["))
        body = body.slice(readGroup(body, body.indexOf("["), "[", "]")[1]);
      out.push({
        t: "ol",
        items: body
          .split(/\\item\b/)
          .slice(1)
          .map((item) => blocks(item, ctx)),
      });
    } else if (env === "aside") {
      const [title, k] = readGroup(body, body.indexOf("{"));
      out.push({
        t: "aside",
        title: trim(inline(title, ctx)),
        c: blocks(body.slice(k), ctx),
      });
    } else if (env === "figure") {
      out.push(figure(body, ctx));
    } else {
      out.push(table(body, ctx));
    }
    pos = end;
  }
}

// ---------------------------------------------------------------------------------------------
// Chapters
// ---------------------------------------------------------------------------------------------

/** Splits at \section* or \subsection*: the text before the first, then [title, text] pairs. */
function split(
  body: string,
  cmd: "section" | "subsection",
): [string, [string, string][]] {
  const parts = body.split(new RegExp(`\\\\${cmd}\\*\\{([^}]*)\\}`));
  const pairs: [string, string][] = [];
  for (let k = 1; k < parts.length; k += 2)
    pairs.push([parts[k]!, parts[k + 1]!]);
  return [parts[0]!, pairs];
}

/** Short addresses for the chapters and the parts of them the navigation links to. */
const SLUGS: [string, string][] = [
  ["Bureaucracy", "bureaucracy"],
  ["Early directions", "early-directions"],
  ["Unexplored end-effectors", "tool-use"],
  ["Real-time reinforcement learning", "real-time-rl"],
  ["Multi-robot collaboration", "multi-robot-collaboration"],
  ["The operation", "the-operation"],
];

function slug(title: string): string {
  const known = SLUGS.find(([start]) => title.startsWith(start));
  if (known) return known[1];
  return title
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const NUMERALS = ["I", "II", "III", "IV", "V", "VI"];

function convert(tex: string): Essay {
  let doc = tex.slice(
    tex.indexOf("\\begin{document}") + "\\begin{document}".length,
    tex.indexOf("\\end{document}"),
  );
  doc = stripComments(doc);
  // The lab's finances stay off the website: the essay ends there just before the budget table,
  // leaving out the table and the funding paragraph after it.
  const finances = doc.indexOf("\\begin{table}");
  if (finances >= 0) doc = doc.slice(0, finances);
  // The cover is set by hand; the masthead and the title replace it on the web.
  doc = doc.slice(doc.indexOf("\\clearpage") + "\\clearpage".length);
  // On paper the reader is pointed to a page number; on the web the chapter is a link away.
  doc = doc.replace(
    /begins on page~\\pageref\{[^}]*\}/,
    "has a chapter of its own",
  );

  const [intro, sections] = split(doc, "section");
  const links = { "sec:operation": "/the-operation" };
  const count = { n: 0 };

  const chapter = (
    s: string,
    label: string,
    title: string,
    tex: string,
    lettered: boolean,
  ): Chapter => {
    const ctx: Ctx = { notes: [], count, links };
    const [lead, subs] = split(tex, "subsection");
    const out: Block[] = blocks(lead, ctx);
    const anchors: Anchor[] = [];
    subs.forEach(([sub, text], j) => {
      const id = slug(sub);
      // Headings go without numbers. The research directions are still listed as anchors (IIa to
      // IIc, as Situational Awareness labels its parts IIIa to IIId) for the build's summary.
      const heading = sub;
      if (lettered)
        anchors.push({
          id,
          label: `${label.split(".")[0]}${"abcdefgh"[j]}. ${sub}`,
        });
      out.push(
        { t: "h2", id, c: trim(inline(heading, ctx)) },
        ...blocks(text, ctx),
      );
    });
    return { slug: s, label, title, blocks: out, notes: ctx.notes, anchors };
  };

  const chapters: Chapter[] = [
    chapter("", "Introduction", "On the Cambrian Explosion", intro, false),
  ];
  sections.forEach(([title, text], k) => {
    const label = `${NUMERALS[k]}. ${title}`;
    chapters.push(
      chapter(
        slug(title),
        label,
        // The chapter's title goes without its numeral (I., II.); the label keeps it.
        title,
        text,
        title.startsWith("Early directions"),
      ),
    );
  });
  return { chapters };
}

// ---------------------------------------------------------------------------------------------

function main() {
  let essay: Essay;
  try {
    essay = convert(readFileSync(path.join(PAPER, "Cambrian.tex"), "utf8"));
  } catch (e) {
    if (e instanceof TexError) {
      console.error(`convert-tex: ${e.message}`);
      process.exit(1);
    }
    throw e;
  }
  writeFileSync(
    path.join(ROOT, "src/content/essay.json"),
    JSON.stringify(essay, null, 1) + "\n",
  );

  mkdirSync(path.join(ROOT, "public/figures"), { recursive: true });
  for (const ch of essay.chapters) {
    for (const b of ch.blocks) {
      if (b.t === "figure")
        copyFileSync(
          path.join(PAPER, "figures", path.basename(b.src)),
          path.join(ROOT, "public", b.src),
        );
    }
  }
  // public/Cambrian.pdf is not copied from the paper: the site's PDF is a version without the lab's
  // finances, put there by hand.
  // The site's face, Exposure, lives in src/fonts on its own; the paper's Benne is not copied.

  const notes = essay.chapters.reduce((sum, ch) => sum + ch.notes.length, 0);
  console.log(
    `Converted ${essay.chapters.length} chapters, ${notes} sidenotes, ${counters.fig} figures, ${counters.tab} table`,
  );
  for (const ch of essay.chapters) {
    console.log(`  /${ch.slug.padEnd(20)} ${ch.label}`);
    for (const a of ch.anchors)
      console.log(`    #${a.id.padEnd(26)} ${a.label}`);
  }
}

main();
