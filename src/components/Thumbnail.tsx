"use client";

import { useRef } from "react";

import { SITE } from "~/lib/site";
import { Contours } from "./contours/Contours";

/** The link preview's size, in CSS px. */
export const THUMB = { width: 1200, height: 630 };

/*
 * The link preview (src/app/opengraph-image.png), laid out at its own size: the masthead's contour
 * lines, held still (no drift, flashes or bursts), behind the title and tagline in the middle.
 * The lines are laid out for a masthead far taller than the frame, so they reach every edge at full
 * strength instead of fading into the page, and keep clear of the text as on the site. The PNG is
 * made from this page; see the README.
 */
export function Thumbnail() {
  const area = useRef<HTMLDivElement>(null);
  return (
    <div
      className="relative isolate overflow-hidden bg-white"
      style={{ width: THUMB.width, height: THUMB.height }}
    >
      <div
        ref={area}
        className="relative"
        style={{ height: THUMB.height * 2.4 }}
      >
        <Contours behind={area} still={7} />
        <div
          id="thumb-text"
          className="absolute inset-x-0 top-0 flex flex-col items-center justify-center text-center"
          style={{ height: THUMB.height }}
        >
          <p
            id="thumb-title"
            className="m-0 text-[58px] leading-[1.2] font-bold whitespace-nowrap text-[#0a0a0a] uppercase"
          >
            {SITE.title}
          </p>
          <p
            id="thumb-tagline"
            className="m-0 mt-[0.55em] text-[46px] leading-[1.2] whitespace-nowrap text-[#6d6d6d]"
          >
            {SITE.tagline}
          </p>
        </div>
      </div>
    </div>
  );
}
