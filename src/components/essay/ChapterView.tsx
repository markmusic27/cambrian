import Link from "next/link";

import type { Chapter, Note } from "~/content/types";
import {
  chapterStartHref,
  CONTACT,
  CONTACT_AFTER,
  essay,
  SITE,
} from "~/lib/site";
import { Blocks } from "./Blocks";
import { Inlines } from "./Inlines";

export function ChapterView({ chapter }: { chapter: Chapter }) {
  const isIntro = chapter.slug === "";
  return (
    <article>
      {/* Two and a quarter times the text on wide screens, a little less on narrow ones. The
          introduction's title is the essay's, already in the header, so it does not mark itself. */}
      <h1
        id="title"
        data-section={isIntro ? undefined : chapter.title}
        className="pdf-bold-title text-heading mt-0 mb-[0.4em] text-[1.9em] leading-[1.1] text-balance min-[641px]:text-[2em] min-[1025px]:text-[2.25em]"
      >
        {chapter.title}
      </h1>
      {isIntro && (
        <>
          <p className="mb-[0.8em] text-[1.2em] leading-[1.3]">
            {SITE.subtitle}
          </p>
          <p className="text-muted mb-[1.5em] text-[1.05em]">
            <em>{SITE.author}</em>, {SITE.date}
          </p>
        </>
      )}
      {/* The theme's .entry-header + .entry-content gap. */}
      <div className="mt-[0.875em]">
        <Blocks blocks={chapter.blocks} />
        {chapter.slug === CONTACT_AFTER && <Blocks blocks={CONTACT} />}
      </div>
      <NextSection after={chapter} />
      <Notes notes={chapter.notes} />
    </article>
  );
}

/**
 * A link to the following chapter, set as situational-awareness.ai sets its "Next post in series":
 * flush right, the chapter's title in bold italic. It comes before the notes, whose rule follows it.
 * The last chapter has none.
 */
function NextSection({ after }: { after: Chapter }) {
  const next =
    essay.chapters[
      essay.chapters.findIndex((ch) => ch.slug === after.slug) + 1
    ];
  if (!next) return null;
  return (
    <nav aria-label="Next section" className="mt-[2.4em] text-right">
      <p className="text-muted">Next section:</p>
      <Link
        href={chapterStartHref(next)}
        className="prose-link pdf-bold italic"
      >
        {next.title}
      </Link>
    </nav>
  );
}

/** The chapter's notes, which the numbers link to on narrow screens. */
function Notes({ notes }: { notes: Note[] }) {
  if (!notes.length) return null;
  return (
    <section
      aria-label="Notes"
      role="doc-endnotes"
      className="border-rule mt-[2.4em] border-t pt-[1.6em] text-[0.8em] leading-[1.5]"
    >
      <ol className="marker:text-muted list-decimal pl-[2.1em]">
        {notes.map((note) => (
          <li
            key={note.n}
            id={`sn-${note.n}`}
            value={note.n}
            className="target:bg-highlight mb-[0.6em] pl-[0.2em]"
          >
            <Inlines nodes={note.c} />{" "}
            <a
              href={`#snref-${note.n}`}
              role="doc-backlink"
              aria-label={`Back to note ${note.n}`}
              className="prose-link no-underline"
            >
              ↩︎
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}
