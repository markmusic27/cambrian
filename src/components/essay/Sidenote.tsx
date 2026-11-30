"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

/** Fired when a note opens, so any other open note closes. */
const OPEN_EVENT = "sidenote:open";
/** How long a hovered note lingers after the pointer leaves it, as in Bigfoot. */
const HOVER_DELAY = 250;
/** The least gap between the bubble and the window's edges, as on vedder.io. */
const EDGE = 8;

type Place = { left: number; below: boolean };

/**
 * A sidenote. The trigger is its number, raised as whatisintelligence.antikythera.org raises its
 * note numbers, in situational-awareness.ai's blue. The bubble is vedder.io's: a plain white box
 * with a thin black border, starting at the number and opening above it, or below when there is no room above. Hovering opens it, and it closes
 * shortly after the pointer leaves. Clicking or tapping keeps it open until clicked again, until a
 * click elsewhere, or until Escape. The notes are also listed at the foot of the page.
 */
export function Sidenote({
  n,
  children,
}: {
  n: number;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [place, setPlace] = useState<Place>({ left: 0, below: false });
  const container = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const bubble = useRef<HTMLSpanElement>(null);
  const timer = useRef<number | undefined>(undefined);

  function show(pin: boolean) {
    window.clearTimeout(timer.current);
    window.dispatchEvent(new CustomEvent<number>(OPEN_EVENT, { detail: n }));
    setOpen(true);
    if (pin) setPinned(true);
  }

  function hide() {
    window.clearTimeout(timer.current);
    setOpen(false);
    setPinned(false);
  }

  function hideSoon() {
    if (pinned) return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(hide, HOVER_DELAY);
  }

  // As on vedder.io: the bubble starts at the number and is kept inside the window.
  function measure() {
    const c = container.current;
    const b = bubble.current;
    if (!c || !b) return;
    const box = c.getBoundingClientRect();
    const viewport = document.documentElement.clientWidth;
    const left = Math.max(
      EDGE,
      Math.min(box.left, viewport - EDGE - b.offsetWidth),
    );
    setPlace({
      left: left - box.left,
      below: box.top - b.offsetHeight < EDGE,
    });
  }

  // Only one note is open at a time.
  useEffect(() => {
    const onOpen = (e: Event) => {
      if ((e as CustomEvent<number>).detail !== n) hide();
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, [n]);

  useLayoutEffect(() => {
    if (open) measure();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!container.current?.contains(e.target as Node)) hide();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      hide();
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", measure);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", measure);
    };
  }, [open]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <span
      ref={container}
      className="relative indent-0"
      onMouseEnter={() => show(false)}
      onMouseLeave={hideSoon}
    >
      {/* The trigger: the note's number, raised and small as whatisintelligence.antikythera.org
          sets its note numbers, in situational-awareness.ai's blue. */}
      <button
        ref={button}
        type="button"
        id={`snref-${n}`}
        aria-expanded={open}
        aria-controls={`sn-pop-${n}`}
        aria-label={`Note ${n}`}
        onClick={() => (open && pinned ? hide() : show(true))}
        className="pdf-bold text-link-hover relative ml-[0.05em] cursor-pointer border-0 bg-transparent p-0 align-super text-[0.8em] leading-[0] not-italic focus:outline-none focus-visible:underline"
      >
        {n}
      </button>

      {/* The bubble: vedder.io's tooltip. */}
      <span
        ref={bubble}
        id={`sn-pop-${n}`}
        role="note"
        aria-hidden={!open}
        style={{ left: place.left }}
        className={`absolute z-50 box-border w-[min(400px,calc(100vw-16px))] rounded-[6px] border border-black bg-white px-[10px] py-[5px] text-left text-[16px] leading-[1.45] font-normal [overflow-wrap:anywhere] text-black not-italic [-webkit-text-stroke:0] ${
          place.below ? "top-full" : "bottom-full"
        } ${open ? "block" : "hidden"}`}
      >
        {children}
      </span>
    </span>
  );
}
