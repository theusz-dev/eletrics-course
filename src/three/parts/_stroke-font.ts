/**
 * A small single-stroke font, like the ones PCB editors use on the
 * silkscreen: every character is a few straight strokes on a 4 × 6 grid
 * (x to the right, y down), so the text can be drawn by a photoplotter
 * (Gerber) as well as by a canvas.
 */
import type { Point } from '../pcb/layout';

/** Strokes as digit pairs "xy" separated by "-", one stroke per space. */
const GLYPHS: Record<string, string> = {
  A: '06-02-20-42-46 04-44',
  B: '00-06-36-45-44-33-03 33-42-41-30-00',
  C: '41-30-10-01-05-16-36-45',
  D: '00-06-26-44-42-20-00',
  E: '40-00-06-46 03-33',
  F: '40-00-06 03-33',
  G: '41-30-10-01-05-16-36-45-43-23',
  H: '00-06 40-46 03-43',
  I: '10-30 20-26 16-36',
  J: '40-45-36-16-05',
  K: '00-06 40-03-46',
  L: '00-06-46',
  M: '06-00-23-40-46',
  N: '06-00-46-40',
  O: '10-30-41-45-36-16-05-01-10',
  P: '06-00-30-41-42-33-03',
  Q: '10-30-41-45-36-16-05-01-10 24-46',
  R: '06-00-30-41-42-33-03 23-46',
  S: '41-30-10-01-02-13-33-44-45-36-16-05',
  T: '00-40 20-26',
  U: '00-05-16-36-45-40',
  V: '00-26-40',
  W: '00-16-23-36-40',
  X: '00-46 40-06',
  Y: '00-23-40 23-26',
  Z: '00-40-06-46',
  0: '10-30-41-45-36-16-05-01-10 05-41',
  1: '11-20-26 16-36',
  2: '01-10-30-41-42-06-46',
  3: '00-40-23-33-44-45-36-16-05',
  4: '36-30-04-44',
  5: '40-00-02-32-43-45-36-06',
  6: '30-10-01-05-16-36-45-44-33-03',
  7: '00-40-16',
  8: '13-02-01-10-30-41-42-33-13-04-05-16-36-45-44-33',
  9: '43-13-02-01-10-30-41-45-36-16',
  '+': '21-25 03-43',
  '-': '03-43',
  '.': '26-26',
  ' ': '',
};

/** Strokes of `text`, centred on `at`, `size` mm tall. Unknown characters throw. */
export function strokeText(text: string, [cx, cy]: Point, size: number): Point[][] {
  const k = size / 6;
  const advance = 6;
  const width = text.length * advance - 2;
  const out: Point[][] = [];
  [...text].forEach((ch, i) => {
    const glyph = GLYPHS[ch];
    if (glyph === undefined) throw new Error(`No stroke glyph for "${ch}"`);
    for (const stroke of glyph.split(' ').filter(Boolean))
      out.push(
        stroke
          .split('-')
          .map(
            (p): Point => [
              cx + (i * advance + Number(p[0]) - width / 2) * k,
              cy + (Number(p[1]) - 3) * k,
            ],
          ),
      );
  });
  return out;
}
