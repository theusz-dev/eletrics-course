import { defineSymbol, num, Upright } from './_kit';
import { formatSI } from '../format';

/** Contactor coil: a rectangle with A1 and A2. */
export default defineSymbol({
  type: 'contactor-coil',
  body: 28,
  half: 12,
  live: ['closed', 'burned'],
  draw: (ctx) => (
    <>
      <rect
        x={-14}
        y={-10}
        width={28}
        height={20}
        className={ctx.live.closed === true ? 'sym-energized' : 'sym-body'}
      />
      <Upright x={-20} y={-7} ctx={ctx} size={7} className="sym-pin">
        A1
      </Upright>
      <Upright x={20} y={-7} ctx={ctx} size={7} className="sym-pin">
        A2
      </Upright>
    </>
  ),
  value: (p) => `bobina ${formatSI(num(p.coilVoltage, 220), 'V')}`,
});
