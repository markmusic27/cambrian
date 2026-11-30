/*
 * Draws the contour lines behind the masthead (config.ts tunes them). The lines are traced with
 * marching squares and printed in typewriter characters, as on the Cambrian website
 * (website/components/field/draw-field.ts), each in its own color, with soft waves running along
 * them, fading unevenly into the white page below the masthead.
 */

import { CONTOURS } from "./config";
import { makeTerrain, random } from "./terrain";

const TAU = Math.PI * 2;
/**
 * The dash is drawn turned to this many directions; one more sprite is the period, and one more a
 * soft round halo (for the bursts).
 */
const ANGLES = 24;
const DOT = ANGLES;
const HALO = ANGLES + 1;

const smoothstep = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/** A smooth wobble in about [-1, 1], varying over a hundred px or so (for the rough edges). */
function wobble(x: number, y: number) {
  return (
    0.5 * Math.sin(0.021 * x + 0.013 * y + 1.3) +
    0.3 * Math.sin(-0.009 * x + 0.026 * y + 4.1) +
    0.2 * Math.sin(0.047 * x - 0.033 * y + 0.7)
  );
}

function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** The characters' face at `px` px: the site's Exposure, by the name next/font gave it. */
export const font = (px: number) =>
  `${px}px ${
    getComputedStyle(document.documentElement)
      .getPropertyValue("--font-exposure")
      .trim() || "Georgia, serif"
  }`;

/** Distance in CSS px between the points each line is sampled at, for placing its characters. */
const SAMPLE = 2;
/** How many samples either side each sample is averaged over, smoothing the traced line's kinks. */
const SMOOTH = 4;

type Glyphs = {
  count: number;
  /** Each character's line, where along it it starts, and whether it is a dash (else a period). */
  line: Uint16Array;
  s0: Float32Array;
  dash: Uint8Array;
  /**
   * Where each character is now (place() moves them): its corner in device px, its sprite, how far
   * along its line, and its strength after the fade into the page and the clear space.
   */
  dx: Float32Array;
  dy: Float32Array;
  kind: Uint8Array;
  along: Float32Array;
  keep: Float32Array;
  /** Per line: its color, its waves' wavenumber, phase and tempo, and its drift in px/s. */
  color: Uint8Array;
  k: Float32Array;
  phase: Float32Array;
  rate: Float32Array;
  speed: Float32Array;
  /** Per line: its length, whether it closes on itself, and its samples' first index and count. */
  len: Float32Array;
  closed: Uint8Array;
  first: Int32Array;
  samples: Int32Array;
  /** The samples, SAMPLE px apart: position, and the dash's sprite there. */
  sx: Float32Array;
  sy: Float32Array;
  sk: Uint8Array;
};

/** A running field of lines: `burst` sets off a burst in a color, `stop` stops it all. */
export type ContourField = { burst: (hex: string) => void; stop: () => void };

/**
 * Starts drawing on `canvas` (as wide as the window) behind a masthead `mast` CSS px tall; the
 * canvas reaches below it as far as the fade does. `boxes` holds a box around each line of text
 * the lines keep clear of, as left, top, right, bottom in the canvas's CSS px. With `still`, the
 * lines are drawn once, as they stand `still` s in, and never move, flash or burst (for the
 * thumbnail).
 */
export function runContours(
  canvas: HTMLCanvasElement,
  mast: number,
  boxes: Float64Array,
  { still }: { still?: number } = {},
): ContourField {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { burst: () => undefined, stop: () => undefined };
  const C = CONTOURS;
  const G = C.glyph;
  const height = makeTerrain();
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // The contour spacing: the typical slope (over a fixed stretch of the terrain, so it is the
  // same at any screen size) times the distance wanted between lines.
  const levelStep = (() => {
    const slopes: number[] = [];
    const d = 4;
    for (let y = 0; y < 2400; y += 37)
      for (let x = 0; x < 2400; x += 37) {
        const h = height(x, y);
        slopes.push(Math.hypot(height(x + d, y) - h, height(x, y + d) - h) / d);
      }
    slopes.sort((a, b) => a - b);
    return slopes[slopes.length >> 1]! * C.lineSpacing;
  })();

  const W = canvas.clientWidth;
  const H = Math.ceil(mast * C.fade.to + C.fade.rough);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.style.height = `${H}px`;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);

  // One sheet of sprites per color: the dash at each angle, the period, and the halo.
  const size = G.size * dpr;
  const cell = 2 * Math.ceil(size * 0.7);
  const sheet = (hex: string) => {
    const a = document.createElement("canvas");
    a.width = cell * (HALO + 1);
    a.height = cell;
    const g = a.getContext("2d")!;
    g.fillStyle = hex;
    g.font = font(size);
    // Each character is centered on its ink, not its baseline, so it sits right on the line.
    const put = (k: number, ch: string, angle: number) => {
      const m = g.measureText(ch);
      g.save();
      g.translate(k * cell + cell / 2, cell / 2);
      g.rotate(angle);
      g.fillText(
        ch,
        -(m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2,
        (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
      );
      g.restore();
    };
    for (let k = 0; k < ANGLES; k++) put(k, "-", (k / ANGLES) * Math.PI);
    put(DOT, ".", 0);
    const r = cell / 2;
    const halo = g.createRadialGradient(
      HALO * cell + r,
      r,
      0,
      HALO * cell + r,
      r,
      r,
    );
    halo.addColorStop(0, hex);
    halo.addColorStop(0.4, `${hex}73`);
    halo.addColorStop(1, `${hex}00`);
    g.fillStyle = halo;
    g.fillRect(HALO * cell, 0, cell, cell);
    return a;
  };
  const atlases = C.colors.map(({ hex }) => sheet(hex));
  // The bursts' colors, each cut into a sheet the first time it is wanted.
  const burstSheets = new Map<string, HTMLCanvasElement>();
  const burstSheet = (hex: string) => {
    let a = burstSheets.get(hex);
    if (!a) burstSheets.set(hex, (a = sheet(hex)));
    return a;
  };

  // The fade into the page: an edge that wanders with x, and patches within.
  const F = C.fade;
  const y0 = mast * F.from;
  const y1 = mast * F.to;
  const ph = [hash(1) * TAU, hash(2) * TAU, hash(3) * TAU];
  const edge = (x: number) =>
    F.rough *
    (0.55 * Math.sin(x / 190 + ph[0]!) +
      0.3 * Math.sin(x / 71 + ph[1]!) +
      0.15 * Math.sin(x / 29 + ph[2]!));
  const keepAt = (x: number, y: number) => {
    const patch = F.patch * (height(x * 2.3 + 4000, y * 2.3 + 9000) * 1.6);
    return (1 - smoothstep(y0, y1, y + edge(x))) * (1 - patch);
  };

  // The clear space around the text (CONTOURS.text): 0 over and right by it, 1 clear of it.
  const T = C.text;
  const reach = Math.max(T.inner + T.edge, T.from + T.fade + T.rough);
  let bl = Infinity;
  let bt = Infinity;
  let br = -Infinity;
  let bb = -Infinity;
  for (let j = 0; j < boxes.length; j += 4) {
    bl = Math.min(bl, boxes[j]!);
    bt = Math.min(bt, boxes[j + 1]!);
    br = Math.max(br, boxes[j + 2]!);
    bb = Math.max(bb, boxes[j + 3]!);
  }
  function clearance(x: number, y: number) {
    if (x < bl - reach || x > br + reach || y < bt - reach || y > bb + reach)
      return 1;
    let d = reach;
    for (let j = 0; j < boxes.length; j += 4) {
      const dy = Math.max(boxes[j + 1]! - y, y - boxes[j + 3]!, 0);
      if (dy >= d) continue;
      const dx = Math.max(boxes[j]! - x, x - boxes[j + 2]!, 0);
      const dd = dx === 0 ? dy : dy === 0 ? dx : Math.hypot(dx, dy);
      if (dd < d) d = dd;
    }
    if (d === 0) return 0; // over the text itself
    if (d >= reach) return 1;
    // Clear by each line; lighter around the text as a whole, its edge wandering more the
    // further it is from the text.
    const near = smoothstep(
      T.inner,
      T.inner + T.edge,
      d + T.wander * wobble(x * 2.3 + 170, y * 2.3),
    );
    const w = T.rough * smoothstep(0, T.from + T.fade * 0.5, d) * wobble(x, y);
    return (
      near *
      (T.keep + (1 - T.keep) * smoothstep(T.from, T.from + T.fade, d + w))
    );
  }

  // How strongly a character shows at each point, after the fade into the page and the clear
  // space around the text: worked out once on a FIELD px grid and read between its points, since
  // the characters drift and look it up every frame.
  const FIELD = 3;
  const pad = G.size;
  const fw = Math.ceil((W + 2 * pad) / FIELD) + 2;
  const fh = Math.ceil((H + 2 * pad) / FIELD) + 2;
  const field = new Float32Array(fw * fh);
  for (let j = 0; j < fh; j++)
    for (let i = 0; i < fw; i++) {
      const x = i * FIELD - pad;
      const y = j * FIELD - pad;
      field[j * fw + i] = Math.min(1, keepAt(x, y) * clearance(x, y));
    }
  function strength(x: number, y: number) {
    const fx = (x + pad) / FIELD;
    const fy = (y + pad) / FIELD;
    if (fx < 0 || fy < 0 || fx >= fw - 1 || fy >= fh - 1) return 0;
    const i = fx | 0;
    const j = fy | 0;
    const tx = fx - i;
    const ty = fy - j;
    const p = j * fw + i;
    const top = field[p]! + (field[p + 1]! - field[p]!) * tx;
    const bot = field[p + fw]! + (field[p + fw + 1]! - field[p + fw]!) * tx;
    return top + (bot - top) * ty;
  }

  const glyphs = trace(W, H);

  // CONTOURS.showClearing: the clear space as a red wash, worked out once on a coarse grid.
  const RED_CELL = 3;
  const red = (() => {
    if (!C.showClearing) return null;
    const cw = Math.ceil(W / RED_CELL) + 1;
    const ch = Math.ceil(H / RED_CELL) + 1;
    const r = document.createElement("canvas");
    r.width = cw;
    r.height = ch;
    const g = r.getContext("2d")!;
    const data = g.createImageData(cw, ch);
    for (let gy = 0; gy < ch; gy++)
      for (let gx = 0; gx < cw; gx++) {
        const x = gx * RED_CELL;
        const y = gy * RED_CELL;
        // Faded with the lines, so it shows only where there are lines to clear.
        const m = clearance(x, y);
        const fade = 1 - smoothstep(y0, y1, y + edge(x));
        const j = (gy * cw + gx) * 4;
        data.data[j] = 228;
        data.data[j + 1] = 38;
        data.data[j + 2] = 38;
        data.data[j + 3] = Math.round((1 - m) * fade * 150);
      }
    g.putImageData(data, 0, 0);
    return { canvas: r, w: cw * RED_CELL * dpr, h: ch * RED_CELL * dpr };
  })();

  function trace(W: number, H: number): Glyphs {
    const step = C.grid;
    const nx = Math.ceil(W / step) + 3;
    const ny = Math.ceil(H / step) + 3;
    const ox = -step;
    const oy = -step;
    const V = new Float32Array(nx * ny);
    let lo = Infinity;
    let hi = -Infinity;
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const x = ox + i * step;
        // Mirrored, the terrain is pinned to the window's right edge.
        const v = height(C.terrain.mirror ? W - x : x, oy + j * step);
        V[j * nx + i] = v;
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
    const k0 = Math.ceil(lo / levelStep - 0.5);
    const k1 = Math.floor(hi / levelStep - 0.5);
    const levels = Math.max(0, k1 - k0 + 1);

    // Where each line crosses a grid edge, once per edge and level, and its neighbors.
    const ids = new Map<number, number>();
    const PX: number[] = [];
    const PY: number[] = [];
    const N1: number[] = [];
    const N2: number[] = [];
    const LV: number[] = []; // each crossing's level
    const cross = (
      key: number,
      ax: number,
      ay: number,
      va: number,
      bx: number,
      by: number,
      vb: number,
      L: number,
    ) => {
      let p = ids.get(key);
      if (p !== undefined) return p;
      const t = (L - va) / (vb - va);
      p = PX.length;
      PX.push(ax + (bx - ax) * t);
      PY.push(ay + (by - ay) * t);
      N1.push(-1);
      N2.push(-1);
      LV.push(Math.round(L / levelStep - 0.5) - k0);
      ids.set(key, p);
      return p;
    };
    const join = (a: number, b: number) => {
      if (N1[a]! < 0) N1[a] = b;
      else N2[a] = b;
      if (N1[b]! < 0) N1[b] = a;
      else N2[b] = a;
    };

    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const v0 = V[j * nx + i]!;
        const v1 = V[j * nx + i + 1]!;
        const v2 = V[(j + 1) * nx + i + 1]!;
        const v3 = V[(j + 1) * nx + i]!;
        const first = Math.max(
          k0,
          Math.ceil(Math.min(v0, v1, v2, v3) / levelStep - 0.5),
        );
        const last = Math.min(
          k1,
          Math.floor(Math.max(v0, v1, v2, v3) / levelStep - 0.5),
        );
        if (first > last) continue;
        const x0 = ox + i * step;
        const y0 = oy + j * step;
        const x1 = x0 + step;
        const y1 = y0 + step;
        const eTop = (j * nx + i) * 2;
        const eBottom = ((j + 1) * nx + i) * 2;
        const eLeft = (j * nx + i) * 2 + 1;
        const eRight = (j * nx + i + 1) * 2 + 1;
        for (let k = first; k <= last; k++) {
          const L = (k + 0.5) * levelStep;
          const lk = k - k0;
          const top = () =>
            cross(eTop * levels + lk, x0, y0, v0, x1, y0, v1, L);
          const bottom = () =>
            cross(eBottom * levels + lk, x0, y1, v3, x1, y1, v2, L);
          const left = () =>
            cross(eLeft * levels + lk, x0, y0, v0, x0, y1, v3, L);
          const right = () =>
            cross(eRight * levels + lk, x1, y0, v1, x1, y1, v2, L);
          const c =
            (v0 > L ? 8 : 0) |
            (v1 > L ? 4 : 0) |
            (v2 > L ? 2 : 0) |
            (v3 > L ? 1 : 0);
          const mid = (v0 + v1 + v2 + v3) / 4 > L;
          switch (c) {
            case 1:
            case 14:
              join(left(), bottom());
              break;
            case 2:
            case 13:
              join(bottom(), right());
              break;
            case 3:
            case 12:
              join(left(), right());
              break;
            case 4:
            case 11:
              join(top(), right());
              break;
            case 6:
            case 9:
              join(top(), bottom());
              break;
            case 7:
            case 8:
              join(left(), top());
              break;
            case 5: // a saddle: the middle decides which corners the line keeps together
              if (mid) {
                join(left(), top());
                join(bottom(), right());
              } else {
                join(left(), bottom());
                join(top(), right());
              }
              break;
            case 10:
              if (mid) {
                join(top(), right());
                join(left(), bottom());
              } else {
                join(left(), top());
                join(bottom(), right());
              }
              break;
          }
        }
      }

    // Follow the crossings into lines: first those that run off the grid, then closed loops.
    const seen = new Uint8Array(PX.length);
    const lines: number[][] = [];
    const follow = (start: number) => {
      const line = [start];
      seen[start] = 1;
      let cur = start;
      for (;;) {
        const a = N1[cur]!;
        const b = N2[cur]!;
        const next = a >= 0 && !seen[a] ? a : b >= 0 && !seen[b] ? b : -1;
        if (next < 0) break;
        line.push(next);
        seen[next] = 1;
        cur = next;
      }
      if (line.length > 2 && (N1[cur] === start || N2[cur] === start))
        line.push(start);
      lines.push(line);
    };
    for (let p = 0; p < PX.length; p++) if (!seen[p] && N2[p]! < 0) follow(p);
    for (let p = 0; p < PX.length; p++) if (!seen[p]) follow(p);

    // Sample each line every SAMPLE px: where it is, which way a dash there points, and how
    // strongly it shows there. The characters slide along these samples.
    const sx: number[] = [];
    const sy: number[] = [];
    const sk: number[] = [];
    const nLines = lines.length;
    const hAt = (x: number, y: number) =>
      height(C.terrain.mirror ? W - x : x, y);
    const len = new Float32Array(nLines);
    const closed = new Uint8Array(nLines);
    const first = new Int32Array(nLines);
    const samples = new Int32Array(nLines);
    const seen2 = new Uint8Array(nLines); // lines that show anywhere
    const angleKind = (dx: number, dy: number) =>
      Math.round(
        ((((Math.atan2(dy, dx) % Math.PI) + Math.PI) % Math.PI) / Math.PI) *
          ANGLES,
      ) % ANGLES;
    lines.forEach((line, li) => {
      const loop = line.length > 2 && line[0] === line[line.length - 1];
      closed[li] = loop ? 1 : 0;
      first[li] = sx.length;
      // The traced line kinks a little at every grid cell, which would make the characters wobble
      // and the dashes flick between angles as they slide past. So it is sampled evenly, then
      // smoothed over SMOOTH samples either side, and each dash takes the smoothed line's heading.
      const rx: number[] = [];
      const ry: number[] = [];
      let s = 0;
      let total = 0;
      for (let n = 0; n + 1 < line.length; n++) {
        const ax = PX[line[n]!]!;
        const ay = PY[line[n]!]!;
        const bx = PX[line[n + 1]!]!;
        const by = PY[line[n + 1]!]!;
        const l = Math.hypot(bx - ax, by - ay);
        while (s <= l) {
          const t = l > 0 ? s / l : 0;
          rx.push(ax + (bx - ax) * t);
          ry.push(ay + (by - ay) * t);
          s += SAMPLE;
        }
        s -= l;
        total += l;
      }
      const m = rx.length;
      const at = (j: number) =>
        loop ? ((j % m) + m) % m : Math.max(0, Math.min(m - 1, j));
      const qx = new Float64Array(m);
      const qy = new Float64Array(m);
      for (let j = 0; j < m; j++) {
        let x = 0;
        let y = 0;
        for (let d = -SMOOTH; d <= SMOOTH; d++) {
          x += rx[at(j + d)]!;
          y += ry[at(j + d)]!;
        }
        qx[j] = x / (2 * SMOOTH + 1);
        qy[j] = y / (2 * SMOOTH + 1);
      }
      for (let j = 0; j < m; j++) {
        const x = qx[j]!;
        const y = qy[j]!;
        if (!seen2[li] && strength(x, y) > 0.01) seen2[li] = 1;
        const a = at(j - 2);
        const b = at(j + 2);
        sx.push(x);
        sy.push(y);
        sk.push(angleKind(qx[b]! - qx[a]!, qy[b]! - qy[a]!));
      }
      len[li] = total;
      samples[li] = sx.length - first[li];
    });

    // Each line's color, picked in proportion to the weights, its waves, and its drift: every line
    // of a level moves at that level's speed, neighboring levels in opposite directions around
    // the hills (CONTOURS.drift).
    const weights = C.colors.map((c) => c.weight);
    const sum = weights.reduce((a, b) => a + b, 0);
    const color = new Uint8Array(nLines);
    const k = new Float32Array(nLines);
    const phase = new Float32Array(nLines);
    const rate = new Float32Array(nLines);
    const speed = new Float32Array(nLines);
    for (let l = 0; l < nLines; l++) {
      let r = hash(l + 53) * sum;
      let c = 0;
      while (c < weights.length - 1 && (r -= weights[c]!) > 0) c++;
      color[l] = c;
      const way = hash(l + 307) < 0.5 ? -1 : 1;
      k[l] = (way * TAU) / (C.wave.length * (0.75 + 0.5 * hash(l + 101)));
      phase[l] = hash(l + 211) * TAU;
      rate[l] = 1 + C.wave.vary * (2 * hash(l + 401) - 1);

      const line = lines[l]!;
      const level = LV[line[0]!]!;
      // Which way is uphill of the line where it starts, so "forward" means the same thing on
      // every line: with the higher ground on the left.
      const p = line[0]!;
      const q = line[1] ?? p;
      const ex = PX[q]! - PX[p]!;
      const ey = PY[q]! - PY[p]!;
      const el = Math.hypot(ex, ey) || 1;
      const mx = (PX[p]! + PX[q]!) / 2;
      const my = (PY[p]! + PY[q]!) / 2;
      const nx2 = (-ey / el) * 3;
      const ny2 = (ex / el) * 3;
      const orient = hAt(mx + nx2, my + ny2) > hAt(mx - nx2, my - ny2) ? 1 : -1;
      const D = C.drift;
      speed[l] =
        orient *
        (level % 2 ? 1 : -1) *
        (D.min + (D.max - D.min) * hash(level + 613));
    }

    // Lay characters along each line that shows, a step apart from a random start. A closed line
    // gets a step that divides it evenly, so its characters stay evenly spaced all the way round.
    const ls: number[] = [];
    const s0: number[] = [];
    const dash: number[] = [];
    for (let li = 0; li < nLines; li++) {
      if (!seen2[li]) continue;
      const line = lines[li]!;
      const rnd = random(
        C.terrain.seed * 7919 +
          li * 104729 +
          Math.round(PX[line[0]!]! * 13 + PY[line[0]!]! * 7),
      );
      const dashes = Math.min(
        0.95,
        Math.max(0.2, G.dash + (rnd() - 0.5) * 0.4),
      );
      const L = len[li]!;
      const step = closed[li]
        ? L / Math.max(1, Math.round(L / G.step))
        : G.step;
      let skipped = false;
      for (let s = rnd() * step; s < L - 1e-3; s += step) {
        if (!skipped && rnd() < G.gap) {
          skipped = true;
          continue;
        }
        skipped = false;
        ls.push(li);
        s0.push(s);
        dash.push(rnd() < dashes ? 1 : 0);
      }
    }

    const count = ls.length;
    return {
      count,
      line: Uint16Array.from(ls),
      s0: Float32Array.from(s0),
      dash: Uint8Array.from(dash),
      dx: new Float32Array(count),
      dy: new Float32Array(count),
      kind: new Uint8Array(count),
      along: new Float32Array(count),
      keep: new Float32Array(count),
      color,
      k,
      phase,
      rate,
      speed,
      len,
      closed,
      first,
      samples,
      sx: Float32Array.from(sx),
      sy: Float32Array.from(sy),
      sk: Uint8Array.from(sk),
    };
  }

  /**
   * Moves every character to where its line's drift has carried it by `time` s, and looks up how
   * strongly it shows there.
   */
  function place(time: number) {
    const g = glyphs;
    const half = cell / 2;
    for (let i = 0; i < g.count; i++) {
      const l = g.line[i]!;
      const L = g.len[l]!;
      let s = (g.s0[i]! + g.speed[l]! * time) % L;
      if (s < 0) s += L;
      const n = g.samples[l]!;
      const f = s / SAMPLE;
      let j = Math.floor(f);
      if (j >= n) j = n - 1;
      const t = f - j;
      const a = g.first[l]! + j;
      const b = j + 1 < n ? a + 1 : g.closed[l] ? g.first[l]! : a;
      const x = g.sx[a]! + (g.sx[b]! - g.sx[a]!) * t;
      const y = g.sy[a]! + (g.sy[b]! - g.sy[a]!) * t;
      const near = t < 0.5 ? a : b;
      g.dx[i] = x * dpr - half; // not rounded: whole pixels would make slow characters tick
      g.dy[i] = y * dpr - half;
      g.kind[i] = g.dash[i] ? g.sk[near]! : DOT;
      g.along[i] = s;
      g.keep[i] = strength(x, y);
    }
  }

  /*
   * Bursts (CONTOURS.burst), as the Cambrian website set off when the pointer came onto its
   * "Cambrian explosion" link: many lines that are showing take on one color at once, their starts
   * staggered a little so it reads as a ripple, each rising to full strength and falling away
   * again, with a faint halo of the color around it.
   */
  const B = C.burst;
  let clock = 0; // seconds, from the animation frames
  let flashes: { line: number; start: number; sheet: HTMLCanvasElement }[] = [];
  let lastBurst = -Infinity;
  const lineFlash = new Float32Array(glyphs.color.length);
  const lineSheet: (HTMLCanvasElement | undefined)[] = [];

  /** Flashes up to `count` showing lines not already flashing, in sheet `s`, over `spread` s. */
  function flash(count: number, s: HTMLCanvasElement, spread: number) {
    const taken = new Set(flashes.map((f) => f.line));
    const made: typeof flashes = [];
    for (let tries = 0; made.length < count && tries < count * 40; tries++) {
      const i = (Math.random() * glyphs.count) | 0;
      const l = glyphs.line[i]!;
      if (glyphs.keep[i]! < 0.5 || taken.has(l)) continue;
      taken.add(l);
      made.push({ line: l, start: clock + Math.random() * spread, sheet: s });
    }
    flashes.push(...made);
    return made;
  }

  function burst(hex: string) {
    if (
      reduce ||
      still !== undefined ||
      !glyphs.count ||
      clock - lastBurst < B.cooldown
    )
      return;
    lastBurst = clock;
    const made = flash(B.count, burstSheet(hex), B.spread);
    // Now and then one or two of the burst's lines flash blue instead.
    if (Math.random() < B.accent.chance) {
      const n = 1 + ((Math.random() * B.accent.most) | 0);
      for (const f of made.slice(0, n)) f.sheet = burstSheet(B.accent.hex);
    }
  }

  // Lone blue flashes, as a Poisson process: exponential gaps averaging accent.every s.
  const gap = () => -Math.log(1 - Math.random()) * B.accent.every;
  let nextLone = gap();

  function draw(time: number) {
    clock = time;
    const g = glyphs;
    place(reduce ? 0 : time);

    if (!reduce && still === undefined && g.count && clock >= nextLone) {
      flash(1, burstSheet(B.accent.hex), 0);
      nextLone = clock + gap();
    }

    // Each flash rises and falls smoothly over its duration.
    for (const f of flashes) lineFlash[f.line] = 0;
    flashes = flashes.filter((f) => clock - f.start < B.duration);
    for (const f of flashes) {
      if (clock < f.start) continue; // a burst's later flash, not begun yet
      const v = Math.sin((Math.PI * (clock - f.start)) / B.duration);
      lineFlash[f.line] = v * v;
      lineSheet[f.line] = f.sheet;
    }

    ctx!.clearRect(0, 0, canvas.width, canvas.height);
    const w = (TAU / C.wave.period) * time;
    for (let i = 0; i < g.count; i++) {
      const l = g.line[i]!;
      const wave = reduce
        ? 1
        : 1 -
          C.wave.depth *
            (0.5 +
              0.5 *
                Math.cos(g.k[l]! * g.along[i]! - w * g.rate[l]! + g.phase[l]!));
      const f = lineFlash[l]!;
      const a =
        (G.alpha + (B.alpha - G.alpha) * f) *
        g.keep[i]! *
        (f > 0 ? 1 - (1 - wave) * (1 - f) : wave);
      if (a < 0.01) continue;
      const x = g.dx[i]!;
      const y = g.dy[i]!;
      const k = g.kind[i]! * cell;
      if (f > 0) {
        // The line's own color giving way to the burst's, with the halo behind it.
        const s = lineSheet[l]!;
        ctx!.globalAlpha = a * f * B.glow;
        ctx!.drawImage(s, HALO * cell, 0, cell, cell, x, y, cell, cell);
        ctx!.globalAlpha = a * f;
        ctx!.drawImage(s, k, 0, cell, cell, x, y, cell, cell);
        if (f > 0.99) continue;
        ctx!.globalAlpha = a * (1 - f);
      } else ctx!.globalAlpha = a;
      ctx!.drawImage(atlases[g.color[l]!]!, k, 0, cell, cell, x, y, cell, cell);
    }
    ctx!.globalAlpha = 1;
    if (red) {
      ctx!.imageSmoothingEnabled = true;
      ctx!.drawImage(red.canvas, 0, 0, red.w, red.h);
    }
  }

  // The waves run only while the lines are on screen, and not at all with reduced motion.
  let frame = 0;
  let last = -Infinity;
  let visible = true;
  const start = performance.now();
  const tick = (now: number) => {
    frame = 0;
    if (!visible) return;
    if (now - last >= 1000 / C.fps) {
      last = now;
      draw((now - start) / 1000);
    }
    frame = requestAnimationFrame(tick);
  };
  draw(still ?? 0);
  const watch = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting;
    if (visible && !reduce && still === undefined && !frame)
      frame = requestAnimationFrame(tick);
  });
  watch.observe(canvas);

  return {
    burst,
    stop: () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
    },
  };
}
