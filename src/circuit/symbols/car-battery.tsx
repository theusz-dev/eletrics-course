import { formatSI } from '../format';
import { defineSymbol, num, Upright } from './_kit';

/** Car battery: the battery plates inside a case. */
export default defineSymbol({
  type: 'car-battery',
  body: 32,
  half: 14,
  draw: (ctx) => (
    <>
      <rect x={-16} y={-14} width={32} height={28} rx={3} className="sym-body" />
      <path d="M-16 0H-8M10 0H16M-8 -9V9M4 -9V9" />
      <path d="M-2 -5V5M10 -5V5" strokeWidth={3.5} strokeLinecap="butt" />
      <path d="M-2 0H4" strokeDasharray="2 2" strokeWidth={1} />
      <Upright x={-21} y={-12} ctx={ctx} size={10} weight={700}>
        +
      </Upright>
    </>
  ),
  value: (p) => `${formatSI(num(p.capacity, 60), 'Ah')}`,
});
