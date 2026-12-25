import { formatSI } from '../format';
import { defineSymbol, num, Upright } from './_kit';

/** Integrated power amplifier: the amplifier triangle in a box. */
export default defineSymbol({
  type: 'power-amp',
  pins: { in: [-3, 0], out: [3, 0], gnd: [0, 3] },
  box: [-30, -24, 60, 54],
  draw: (ctx) => (
    <>
      <path d="M-30 0H-22M22 0H30M0 20V30" />
      <rect x={-22} y={-20} width={44} height={40} rx={3} className="sym-body" />
      <path d="M-10 -12V12L12 0Z" />
      <Upright x={14} y={-12} ctx={ctx} size={9}>
        AP
      </Upright>
    </>
  ),
  value: (p) => `ganho ${formatSI(num(p.gain, 20), '')}`.trim(),
});
