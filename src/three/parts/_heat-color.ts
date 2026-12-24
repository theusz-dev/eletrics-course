import { Color } from 'three';

/** Colours of a thermal camera, from 25 °C to 240 °C. */
const HEAT: [number, string][] = [
  [25, '#2b2f8f'],
  [70, '#7a1f9c'],
  [115, '#d0305a'],
  [160, '#f4762a'],
  [205, '#fdc33a'],
  [245, '#fff6c8'],
];
export function heatColor(t: number): string {
  if (t <= HEAT[0]![0]) return HEAT[0]![1];
  for (let i = 1; i < HEAT.length; i++) {
    const [t1, c1] = HEAT[i]!;
    const [t0, c0] = HEAT[i - 1]!;
    if (t <= t1)
      return `#${new Color(c0).lerp(new Color(c1), (t - t0) / (t1 - t0)).getHexString()}`;
  }
  return HEAT[HEAT.length - 1]![1];
}
