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
- `src/styles/globals.css`: fonts, colors and the drop cap.

Everything is set in Exposure (`src/fonts`, in its regular, italic, bold and bold italic): the
text, the masthead and its contents' numbers, and the contour lines' characters. Only the math
keeps KaTeX's faces. The PDF stays in Benne. The masthead's title and tagline follow
situational-awareness.ai; its contents follow anthropic.com's model pages. The header at the top of
the window is drawn in the "difference" blend, so it inverts whatever lies beneath it; the
masthead's contour lines keep clear of its text instead.

## The PDF

`public/Cambrian.pdf`, linked as "Full essay as PDF", is a version of the paper without the lab's
finances (no budget table or funding paragraph), the same cut as the website. It is put there by hand;
`npm run content` leaves it alone, so the paper's own PDF never replaces it.

## The link preview

`src/app/opengraph-image.png` (and its copy, `twitter-image.png`) is the image shown when the site
is shared: the masthead's contour lines, held still, behind the title and tagline in Exposure,
2400 × 1260 (1200 × 630 at twice the resolution). It is made from the `/thumbnail` page
(`src/components/Thumbnail.tsx`), which is not linked anywhere and asks search engines to skip it.
To remake it after changing the title, tagline or lines, open `/thumbnail` in the dev server at a
1200 × 630 window on a 2× screen, then draw the page's canvas and its two lines of text into a
2400 × 1260 canvas and save it over both files. The title is set in capitals with CSS, so it has to
be drawn upper-cased.
