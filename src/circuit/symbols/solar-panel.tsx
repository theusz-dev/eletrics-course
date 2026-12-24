import { formatSI } from '../format';
import { Arrow, defineSymbol, num, Upright } from './_kit';

/** IEC photovoltaic generator: a box with the battery plates inside and light arrows; pin a is +. */
export default defineSymbol({
  type: 'solar-panel',
  body: 36,
  half: 24,
  live: ['bypassed'],
  draw: (ctx) => (
    <>
      <rect x={-18} y={-12} width={36} height={24} rx={2} className="sym-body" />
      <path d="M-18 0H-3M3 0H18" />
      <path d="M-3 -8V8" />
      <path d="M3 -4V4" strokeWidth={4} strokeLinecap="butt" />
      <g strokeWidth={1.4}>
        <Arrow x1={-12} y1={-26} x2={-5} y2={-15} size={4} />
        <Arrow x1={-2} y1={-26} x2={5} y2={-15} size={4} />
      </g>
      <Upright x={-24} y={-10} ctx={ctx} size={10} weight={700}>
        +
      </Upright>
    </>
  ),
  value: (p) => formatSI(num(p.irradiance, 1000), 'W/m²'),
});
