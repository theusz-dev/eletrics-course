import { formatSI } from '../format';
import { defineSymbol, num, Upright } from './_kit';

/** Fence energizer: a box with the high-voltage bolt, output, return and earth. */
export default defineSymbol({
  type: 'fence-energizer',
  pins: { out: [5, -2], ret: [5, 0], gnd: [5, 2] },
  box: [-40, -30, 90, 60],
  live: ['alarm'],
  draw: (ctx) => (
    <>
      <path d="M38 -20H50M38 0H50M38 20H50" />
      <rect x={-40} y={-30} width={78} height={60} rx={4} className="sym-body" />
      <path
        d="M-16 -18L-27 3H-19L-23 18L-10 -5H-18L-12 -18Z"
        className={ctx.live.alarm === true ? 'sym-danger' : 'sym-accent'}
        strokeWidth={1.4}
      />
      {(
        [
          [-20, 'SAÍDA'],
          [0, 'RETORNO'],
          [20, 'TERRA'],
        ] as const
      ).map(([y, text]) => (
        <Upright key={text} x={35} y={y} ctx={ctx} size={7} anchor="end" className="sym-pin">
          {text}
        </Upright>
      ))}
    </>
  ),
  value: (p) => formatSI(num(p.voltage, 9000), 'V'),
});
