import { formatSI } from '../format';
import { defineSymbol, num, Upright } from './_kit';

/** Three-phase induction motor with both ends of the three windings brought out. */
export default defineSymbol({
  type: 'ac-motor-3ph-6t',
  pins: { u1: [-2, -3], v1: [0, -3], w1: [2, -3], w2: [-2, 3], u2: [0, 3], v2: [2, 3] },
  box: [-24, -30, 48, 60],
  live: ['rpm'],
  draw: (ctx) => (
    <>
      <path d="M-20 -30V-18L-11 -11M0 -30V-16M20 -30V-18L11 -11M-20 30V18L-11 11M0 30V16M20 30V18L11 11" />
      <circle r={16} className="sym-body" />
      <Upright x={0} y={-4} ctx={ctx} size={12} weight={700}>
        M
      </Upright>
      <Upright x={0} y={8} ctx={ctx} size={8} weight={600}>
        3~
      </Upright>
      {(
        [
          ['U1', -27, -24],
          ['V1', 7, -24],
          ['W1', 27, -24],
          ['W2', -27, 24],
          ['U2', 7, 24],
          ['V2', 27, 24],
        ] as const
      ).map(([name, x, y]) => (
        <Upright key={name} x={x} y={y} ctx={ctx} size={7} className="sym-pin">
          {name}
        </Upright>
      ))}
    </>
  ),
  value: (p) => formatSI(num(p.power, 750), 'W'),
});
