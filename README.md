# On the Cambrian Explosion, as a website

The whitepaper as a website, laid out after [situational-awareness.ai](https://situational-awareness.ai/),
with sidenotes after [vedder.io](https://vedder.io/misc/end_of_robot_learning.html). It is a
[create-t3-app](https://create.t3.gg/) project: Next.js (App Router), React, TypeScript and Tailwind CSS.

It is served at [cambrianresearch.org](https://cambrianresearch.org). The site it replaced, the ASCII
mobile after Calder, is kept as it was in [`old-website/`](old-website/), outside this build.

## The text

The LaTeX source, `../whitepaper/Cambrian.tex`, is the only copy of the essay. After editing it, run:

```bash
npm run content
```

`scripts/convert-tex.ts` turns the LaTeX into `src/content/essay.json` (typed by
`src/content/types.ts`) and copies in the figures and the fonts. Commit what it writes, so the
site builds without the whitepaper folder beside it. It stops on any LaTeX command it does not know,
so nothing is silently dropped.

## Running it

```bash
npm install
npm run dev
```

`npm run build` prerenders every page as static HTML. `npm run check` lints and typechecks.

## Where things are

- `src/app`: the introduction (`page.tsx`) and the other chapters (`[slug]/page.tsx`).
- `src/components/SiteShell.tsx`, `Masthead.tsx` and `ScrollHeader.tsx`: the masthead and its
  contents, and the header that stays at the top of the window once the page is scrolled.
- `src/components/contours`: the colored contour lines behind the masthead, ported from the Cambrian
  website's background (`config.ts` tunes them).
- `src/components/essay`: the renderer for the essay's blocks and inline text, and the sidenotes.
- `src/styles/globals.css`: fonts, colors, the PDF's faked bold and the drop cap.

Everything is set in Benne, the face of both the PDF and situational-awareness.ai, apart from the
typewriter face (CMU Typewriter) of the contour lines and the contents' numbers. The masthead's title
and tagline follow situational-awareness.ai; its contents follow anthropic.com's model pages. The
header at the top of the window is drawn in the "difference" blend, so it inverts whatever lies
beneath it; the masthead's contour lines keep clear of its text instead. In the essay, bold is
drawn the way the PDF draws it, by stroking each letter's outline: 2.5% of the type size for bold
text (a little lighter than the PDF's 3.5%) and 1.6% for titles, as in the PDF.

## The PDF

`public/Cambrian.pdf`, linked as "Full essay as PDF", is a version of the paper without the lab's
finances (no budget table or funding paragraph), the same cut as the website. It is put there by hand;
`npm run content` leaves it alone, so the paper's own PDF never replaces it.
