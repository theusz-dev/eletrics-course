import { Arrow, defineSymbol, num } from './_kit';

const SURFACES: [number, string][] = [
  [0.9, 'branco'],
  [0.45, 'cinza'],
  [0.2, 'escuro'],
  [0.05, 'preto'],
];

/**
 * Reflective infrared sensor: an infrared LED and a phototransistor side by
 * side in one body, both looking down at the floor drawn under them. The
 * light leaves the LED, bounces off the floor and comes back up into the
 * transistor, so the arrows make a V instead of crossing the package.
 */
export default defineSymbol({
  type: 'reflective-sensor',
  pins: { a: [-3, -1], k: [-3, 1], c: [3, -1], e: [3, 1] },
  box: [-30, -20, 60, 52],
  draw: ({ params }) => {
    const r = num(params.reflectance, 0.9);
    const shade = Math.round(255 * (0.15 + 0.8 * Math.min(1, Math.max(0, r))));
    return (
      <>
        <rect x={-22} y={-20} width={44} height={36} rx={3} strokeWidth={1.2} />
        <path d="M-30 -10H-14V-6M-30 10H-14V6" />
        <path d="M-20 -6H-8L-14 5Z" className="sym-fill" />
        <path d="M-20 6H-8" />
        <path d="M8 -9V9" strokeWidth={2.6} />
        <path d="M8 -4L16 -10H30M16 10H30" />
        <Arrow x1={8} y1={4} x2={16} y2={10} size={5} />
        {/* Floor under the sensor, shaded by its reflectance. */}
        <rect
          x={-24}
          y={24}
          width={48}
          height={6}
          style={{ fill: `rgb(${shade} ${shade} ${shade})` }}
          strokeWidth={0.8}
        />
        <g strokeWidth={1.2}>
          <Arrow x1={-10} y1={10} x2={-2} y2={23} size={4} />
          <Arrow x1={2} y1={23} x2={6} y2={13} size={4} />
        </g>
      </>
    );
  },
  value: (p) => {
    const r = num(p.reflectance, 0.9);
    const best = SURFACES.reduce((a, b) => (Math.abs(b[0] - r) < Math.abs(a[0] - r) ? b : a));
    return `${best[1]}, ${String(num(p.distance, 3)).replace('.', ',')} mm`;
  },
});
