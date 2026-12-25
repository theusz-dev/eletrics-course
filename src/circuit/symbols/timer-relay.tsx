import { formatSI } from '../format';
import { defineSymbol, num, Upright } from './_kit';

/** On-delay timer relay: a coil with the slow-operating box (crossed half) and A1, A2. */
export default defineSymbol({
  type: 'timer-relay',
  body: 36,
  half: 12,
  live: ['energized', 'done'],
  draw: (ctx) => (
    <>
      <rect
        x={-18}
        y={-10}
        width={36}
        height={20}
        className={ctx.live.energized === true ? 'sym-energized' : 'sym-body'}
      />
      <path d="M-8 -10V10M-18 -10L-8 10M-18 10L-8 -10" />
      <Upright x={-24} y={-7} ctx={ctx} size={7} className="sym-pin">
        A1
      </Upright>
      <Upright x={24} y={-7} ctx={ctx} size={7} className="sym-pin">
        A2
      </Upright>
    </>
  ),
  value: (p) => `ajuste ${formatSI(num(p.delay, 5), 's')}`,
});
