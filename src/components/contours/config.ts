/*
 * The contour lines behind the masthead, after the Cambrian website's background
 * (website/components/field/): a gently rolling terrain's contour lines, printed in typewriter
 * characters (dashes turned to follow the line, and periods), with soft waves running along them.
 * Here each line has a color of its own, taken from living things, and the lines fade unevenly
 * into the white page below the masthead. Lengths are CSS px, times seconds.
 */

export const CONTOURS = {
  /** The terrain (terrain.ts): its seed, the size of its broad features, layers, and warp. */
  terrain: { seed: 5, scale: 1000, layers: 3, warp: 0.45, mirror: true },
  /** Typical distance between neighboring contour lines. */
  lineSpacing: 30,
  /** How finely the terrain is sampled to trace its lines. */
  grid: 6,
  /**
   * The characters along each line: one every `step` px, in the typewriter face at `size` px, at
   * opacity `alpha` in the line's color. About `dash` of them are dashes, the rest periods, with
   * the odd gap.
   */
  glyph: { size: 12, step: 6.5, alpha: 0.85, dash: 0.6, gap: 0.05 },

  /**
   * The colors, each with how often a line takes it: the matte greens and browns of a Cambrian
   * seabed (algal mats, mud, shale and sandstone), kept close to gray so they read as one quiet
   * texture rather than a rainbow.
   */
  colors: [
    { name: "algal mat", hex: "#5d7450", weight: 1.2 },
    { name: "lichen", hex: "#788660", weight: 1 },
    { name: "olive mud", hex: "#6e6944", weight: 1 },
    { name: "sea grass", hex: "#546f5e", weight: 0.9 },
    { name: "sage", hex: "#7c8a6e", weight: 0.9 },
    { name: "umber", hex: "#755f47", weight: 1.1 },
    { name: "clay", hex: "#8b6e52", weight: 0.9 },
    { name: "sandstone", hex: "#9a8462", weight: 0.9 },
    { name: "shale", hex: "#66655b", weight: 1 },
    { name: "silt", hex: "#8a8472", weight: 0.8 },
  ],

  /**
   * The waves: along each line a soft gradient from white up to the line's full color and back,
   * about `length` px from one colored stretch to the next, passing every `period` seconds, each
   * line at its own tempo (up to `vary` faster or slower). `depth` is how far they fade: 0.75
   * keeps every line at no less than 25% of its strength while still visibly drifting (1 would fade
   * them all the way out, as on the Cambrian website).
   */
  wave: { depth: 0.75, length: 700, period: 3, vary: 0.35 },
  /**
   * The drift: the dashes and periods creep along their lines, every line of a contour level at
   * that level's speed, between `min` and `max` px/s, neighboring levels in opposite directions
   * around the hills. Held still with reduced motion.
   */
  drift: { min: 2, max: 9 },
  /** Redraws per second while the waves run. */
  fps: 30,

  /**
   * The fade into the page: the lines are at full strength down to `from` of the masthead's
   * height and gone by `to` of it (beyond 1 reaches below it, behind the start of the essay, which
   * stays where it is), the edge wandering up and down by
   * up to `rough` px, and patchy within by `patch`, so it never reads as a straight band.
   */
  fade: { from: 0.55, to: 1.4, rough: 90, patch: 0.35 },

  /**
   * Clear space around the text (the title, tagline and contents, and any of the essay the lines
   * reach), following its lines rather than boxing the whole of it, as on the Cambrian website.
   * Right around each line it is fully clear within `inner`, the lines coming back softly over
   * `edge`, that edge wandering by up to `wander`. Around the text as a whole they stay lighter, at
   * `keep` of their strength from `from` out, reaching full strength `fade` further, that edge
   * wandering by up to `rough`.
   */
  text: {
    inner: 4,
    edge: 50,
    wander: 10,
    keep: 0.35,
    from: 12,
    fade: 100,
    rough: 32,
  },
  /**
   * Bursts: pointing at an entry in the contents (anything marked data-burst, whose value is the
   * color) flashes `count` lines at once in that color, rising to opacity `alpha` and falling away
   * over `duration` s, their starts scattered over `spread` s, each with a halo of the color at
   * `glow` of its opacity. Another can't start until `cooldown` s after the last. With chance
   * `accent.chance` a burst turns one or two of its lines (`accent.most` at most) the `accent.hex`
   * blue of the links on hover instead. Apart from bursts, a single line flashes in that blue at
   * random, as a Poisson process averaging one every `accent.every` s. Held still with reduced
   * motion.
   */
  burst: {
    count: 14,
    alpha: 0.65,
    duration: 2.9,
    spread: 0.6,
    cooldown: 0.35,
    glow: 0.08,
    accent: { hex: "#0000ff", chance: 0.2, most: 2, every: 5 },
  },

  /**
   * For tuning: paints the clear space red (solid where it is fully clear, fading out where the
   * lines come back), so its edge can be seen. Leave false on the live page.
   */
  showClearing: false,
};
