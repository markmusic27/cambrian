"use client";

import Link from "next/link";
import { useLayoutEffect, useRef } from "react";

import { NAV, SITE } from "~/lib/site";
import { Contours } from "./contours/Contours";

/** A run of periods longer than any gap it fills; the row clips it. */
const LEADER = ".".repeat(240);

/**
 * Shrinks each wrapped title in the contents to its widest line. A title that wraps (on phones) is
 * otherwise as wide as all the room it has, its first line set flush right well short of the
 * leader, so the periods would stop short of it. One that fits on a line is left as it is.
 */
function fitTitles(list: HTMLElement) {
  const range = document.createRange();
  for (const label of list.querySelectorAll<HTMLElement>("[data-title]")) {
    label.style.width = "";
    range.selectNodeContents(label);
    // The extent of each line, keyed by where it sits.
    const lines = new Map<number, [number, number]>();
    for (const r of range.getClientRects()) {
      if (!r.width) continue;
      const key = Math.round(r.top);
      const line = lines.get(key);
      lines.set(
        key,
        line
          ? [Math.min(line[0], r.left), Math.max(line[1], r.right)]
          : [r.left, r.right],
      );
    }
    if (lines.size < 2) continue;
    const widest = Math.max(...[...lines.values()].map(([l, r]) => r - l));
    label.style.width = `${Math.ceil(widest) + 1}px`;
  }
}

/*
 * The masthead: the title and tagline as situational-awareness.ai sets them, over colored contour
 * lines (contours/) that fade into the page below, then the contents, set as anthropic.com sets the
 * contents of its model pages: each entry's number in brackets in a typewriter face, a leader of
 * periods, and its title, a size smaller below 768px. Each chapter's subsections are listed under it,
 * indented, a touch smaller and in a lighter gray. Pointing at an entry bursts the contour lines
 * into a dark gray, now and then with a line or two of blue (data-burst; site.ts sets the color).
 * The lines keep a rough patch of white clear around all of it (contours/config.ts, CONTOURS.text).
 * (Class names are written out in full so Tailwind can find them.)
 */
export function Masthead({ current }: { current: string }) {
  const area = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);

  // Fitted before the first paint, again once the faces are in (before the contour lines measure
  // the text), and whenever the contents change width.
  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    const fit = () => fitTitles(el);
    fit();
    let stopped = false;
    void document.fonts.ready.then(() => {
      if (!stopped) fit();
    });
    let width = el.clientWidth;
    const watch = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      fit();
    });
    watch.observe(el);
    return () => {
      stopped = true;
      watch.disconnect();
    };
  }, []);

  return (
    <div ref={area} className="relative flow-root">
      <Contours behind={area} />

      <div>
        <header className="relative mx-auto mt-[2.625em] mb-[1.75em] min-h-[1em] px-[1.75em] text-center text-[18px] [overflow-wrap:break-word]">
          {/* The theme's clearfix (display: table before and after) keeps the title's top margin
              from collapsing into the header's. */}
          <div className="before:table before:content-['_'] after:clear-both after:table after:content-['_']">
            <p className="mt-[0.4375em] text-[38px] leading-[1.2] font-bold text-[#0a0a0a] uppercase">
              <Link href="/" className="text-inherit no-underline">
                {SITE.title}
              </Link>
            </p>
            {/* The site's 0.75 line height, loosened on phones, where this longer tagline wraps. */}
            <p className="mt-[0.4375em] text-[30px] leading-[1.05] text-[#6d6d6d] min-[32.375em]:leading-[0.75]">
              {SITE.tagline}
            </p>
          </div>
        </header>

        <nav
          aria-label="Contents"
          className="mx-auto box-content max-w-[440px] px-[18px] pt-[0.5em] pb-[1.5em] min-[768px]:px-[1.75em]"
        >
          <ol
            ref={list}
            className="m-0 list-none p-0 text-[16px] leading-[1.15] text-[#0c0707] min-[768px]:text-[18px] min-[768px]:leading-none"
          >
            {NAV.map((item) => {
              const isCurrent = item.key === current;
              return (
                <li
                  key={item.key}
                  // Subsections are indented under their chapters, a touch smaller and in a lighter gray.
                  className={
                    item.sub
                      ? "pl-[1.6em] text-[15px] text-[#8a8a8a] min-[768px]:text-[17px]"
                      : undefined
                  }
                >
                  <Link
                    href={item.href}
                    // A chapter changes beneath the contents without the page scrolling; a
                    // subsection's link scrolls to its heading.
                    scroll={!!item.sub}
                    aria-current={isCurrent ? "page" : undefined}
                    data-burst={item.color}
                    className={`flex items-baseline gap-[2px] rounded-[2px] py-[7px] text-inherit no-underline transition-[opacity,color] duration-200 hover:text-[#0000ff] focus-visible:text-[#0000ff] focus-visible:outline-2 focus-visible:outline-offset-[3px] ${
                      isCurrent ? "opacity-60" : ""
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="font-mono text-[13px] leading-none whitespace-nowrap min-[768px]:text-[15px]"
                    >
                      [{item.num}]
                    </span>
                    <span
                      aria-hidden="true"
                      className="mx-[4px] min-w-[16px] flex-1 overflow-hidden tracking-[1px] whitespace-nowrap"
                    >
                      {LEADER}
                    </span>
                    <span data-title className="text-right">
                      {item.label}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>
    </div>
  );
}
