"use client";

import { useEffect, useRef } from "react";

import { CONTOURS } from "./config";
import { type ContourField, font, runContours } from "./draw";

/**
 * A box around each line of text in `roots` that starts above `below` (CSS px down the canvas),
 * as left, top, right, bottom measured from the canvas's corner: the boxes of its runs of text
 * joined along each line, as on the Cambrian website (website/components/field/draw-field.ts).
 */
function measureText(
  roots: Element[],
  canvas: HTMLCanvasElement,
  below: number,
): Float64Array {
  const origin = canvas.getBoundingClientRect();
  const runs: number[][] = [];
  const range = document.createRange();
  for (const root of roots) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent?.trim()) continue;
      // Text its box clips (the contents' leaders, longer than the gap they fill) counts only
      // as far as it shows.
      const parent = n.parentElement;
      const clip =
        parent && getComputedStyle(parent).overflow !== "visible"
          ? parent.getBoundingClientRect()
          : null;
      range.selectNodeContents(n);
      for (const r of range.getClientRects()) {
        const left = clip ? Math.max(r.left, clip.left) : r.left;
        const right = clip ? Math.min(r.right, clip.right) : r.right;
        const t = r.top - origin.top;
        if (right > left && r.height > 0 && t < below)
          runs.push([
            left - origin.left,
            t,
            right - origin.left,
            r.bottom - origin.top,
          ]);
      }
    }
  }

  // Join the runs that share a line (they overlap top to bottom and nearly touch side to side).
  runs.sort((a, b) => a[1]! - b[1]! || a[0]! - b[0]!);
  const lines: number[][] = [];
  for (const run of runs) {
    const line = lines.find((b) => {
      const overlap = Math.min(b[3]!, run[3]!) - Math.max(b[1]!, run[1]!);
      return (
        overlap > 0.5 * Math.min(b[3]! - b[1]!, run[3]! - run[1]!) &&
        run[0]! < b[2]! + 12 &&
        run[2]! > b[0]! - 12
      );
    });
    if (line) {
      line[0] = Math.min(line[0]!, run[0]!);
      line[1] = Math.min(line[1]!, run[1]!);
      line[2] = Math.max(line[2]!, run[2]!);
      line[3] = Math.max(line[3]!, run[3]!);
    } else lines.push([...run]);
  }
  return Float64Array.from(lines.flat());
}

/**
 * The colored contour lines behind the masthead (draw.ts draws them, config.ts tunes them). The
 * canvas sits at the top of the page, under everything, so it scrolls away with the masthead, and
 * reaches a little way behind the start of the essay without moving it. The lines keep clear of the
 * text: the masthead's (`behind`) and the essay's (in main) as far down as the lines reach. It is
 * laid out again when the window's width or the text's layout changes, sets off a burst of color
 * when the pointer comes onto an entry in the contents (data-burst), and once the typewriter
 * face has loaded (until then the characters are cut from a fallback face).
 */
export function Contours({
  behind,
  still,
}: {
  behind: React.RefObject<HTMLElement | null>;
  /** Draw the lines once, as they stand this many seconds in, and leave them (the thumbnail). */
  still?: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    const mast = behind.current;
    const main = document.querySelector("main");
    if (!el || !mast) return;
    let field: ContourField | null = null;
    let size = "";
    const start = () => {
      const next = `${el.clientWidth}x${mast.offsetHeight}x${main?.offsetHeight ?? 0}`;
      if (next === size) return;
      size = next;
      field?.stop();
      const reach = mast.offsetHeight * CONTOURS.fade.to + CONTOURS.fade.rough;
      const roots = main ? [mast, main] : [mast];
      field = runContours(
        el,
        mast.offsetHeight,
        measureText(roots, el, reach),
        {
          still,
        },
      );
    };
    // Drawn at once, and again when the faces are in (Exposure for the characters, and every
    // face for where the text sits).
    let stopped = false;
    void Promise.all([
      document.fonts.load(font(12)).catch(() => undefined),
      document.fonts.ready,
    ]).then(() => {
      if (stopped) return;
      size = "";
      start();
    });
    const watch = new ResizeObserver(() => start());
    watch.observe(mast);
    watch.observe(el);
    if (main) watch.observe(main);
    // The pointer (or the keyboard's focus) coming onto anything marked data-burst sets off a
    // burst in its color; moving within it doesn't.
    const onOver = (e: Event) => {
      const target =
        e.target instanceof Element
          ? e.target.closest<HTMLElement>("[data-burst]")
          : null;
      const from = (e as PointerEvent | FocusEvent).relatedTarget;
      if (!target || (from instanceof Node && target.contains(from))) return;
      if (target.dataset.burst) field?.burst(target.dataset.burst);
    };
    document.addEventListener("pointerover", onOver);
    document.addEventListener("focusin", onOver);
    return () => {
      stopped = true;
      watch.disconnect();
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("focusin", onOver);
      field?.stop();
    };
  }, [behind, still]);

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 w-full"
    />
  );
}
