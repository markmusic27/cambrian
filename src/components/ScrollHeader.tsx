"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { SITE, unlabeled } from "~/lib/site";

type Section = { id: string; text: string };

/**
 * A section heading counts as passed once its top is within its scroll margin of the header's lower
 * edge. Links land a heading exactly there (scroll-padding-top in globals.css is the header's
 * height, and headings add a scroll margin), and this slack absorbs rounding.
 */
const SLACK = 4;

/**
 * On phones, the header's white backdrop fades out over this many px of scrolling once the contents
 * (the end of the masthead) have gone up past the top of the window.
 */
const COVER_FADE = 120;
/** How far the backdrop reaches below the header, fading from white to clear over that height. */
const COVER_EDGE = 32;

/*
 * The header that stays at the top of the window, after whatisintelligence.antikythera.org's. It
 * appears once the masthead has scrolled away and holds one centered line: the essay's title,
 * until a heading has been passed, then the part of the page being read, the chapter or the section
 * within it, centered and wrapping onto a second line, evenly, when it is too long for one. It is white
 * and drawn in the "difference" blend, so wherever it crosses the page it inverts what is beneath:
 * black over white paper, white over black text. On phones a white backdrop sits beneath it while
 * the end of the contents is just below the top of the window (as when a link lands on a chapter),
 * so they don't show through, and fades away as they scroll off (COVER_FADE).
 * Headings mark themselves for it with
 * data-section (see ChapterView and Blocks).
 */
export function ScrollHeader() {
  const bar = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const [section, setSection] = useState<Section | null>(null);

  // A handful of measurements per scroll event, so they run as the events come.
  useEffect(() => {
    function update() {
      const top = bar.current?.offsetHeight ?? 0;
      // Shown once the masthead has scrolled away, the page's own title still below it.
      const main = document.querySelector("main");
      const isShown = !!main && main.getBoundingClientRect().top < top;
      setShown(isShown);

      // On phones, a white backdrop behind the header hides the end of the contents while it is
      // still just beneath (as when a link lands on a chapter), fading as they scroll away.
      if (cover.current) {
        const contents = document.querySelector('nav[aria-label="Contents"]');
        const below = contents
          ? contents.getBoundingClientRect().bottom
          : -Infinity;
        const opacity = isShown
          ? Math.min(1, Math.max(0, 1 + below / COVER_FADE))
          : 0;
        cover.current.style.opacity = `${opacity}`;
        cover.current.style.height = `${top + COVER_EDGE}px`;
      }

      let current: Section | null = null;
      for (const el of document.querySelectorAll<HTMLElement>(
        "main [data-section]",
      )) {
        // The chapter's title counts once it has gone wholly under the header, so the header never
        // repeats a title still in view; a section counts as soon as it reaches the header.
        // Links land a heading its scroll margin below the header, so that much still counts.
        const box = el.getBoundingClientRect();
        const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
        if ((el.tagName === "H1" ? box.bottom : box.top) > top + margin + SLACK)
          break;
        current = { id: el.id, text: unlabeled(el.dataset.section ?? "") };
      }
      setSection((prev) =>
        prev?.id === current?.id && prev?.text === current?.text
          ? prev
          : current,
      );
    }

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <>
      {/* The phones' backdrop, under the header and outside its blend (see update), its last 32px
          (COVER_EDGE) fading to clear. */}
      <div
        ref={cover}
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-30 hidden bg-[linear-gradient(to_bottom,#fff_calc(100%-32px),#fff0)] opacity-0 max-[640px]:block"
      />
      <div
        ref={bar}
        aria-hidden={!shown}
        className={`pointer-events-none fixed inset-x-0 top-0 z-40 px-(--pad-body) py-[calc(var(--base)*1.4)] text-white mix-blend-difference transition-opacity duration-200 ${
          shown ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="mx-auto flex max-w-(--width-text) justify-center text-center text-(length:--base) leading-[1.2] font-black">
          {section ? (
            <a
              href={`#${section.id}`}
              tabIndex={shown ? undefined : -1}
              className={`min-w-0 text-balance text-inherit no-underline ${shown ? "pointer-events-auto" : ""}`}
            >
              {section.text}
            </a>
          ) : (
            <Link
              href="/"
              tabIndex={shown ? undefined : -1}
              className={`min-w-0 text-balance text-inherit no-underline ${shown ? "pointer-events-auto" : ""}`}
            >
              {SITE.metaTitle}
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
