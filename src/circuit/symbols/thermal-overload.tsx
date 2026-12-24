import { formatSI } from '../format';
import { defineSymbol, num } from './_kit';

/** Three-pole thermal overload relay: a heater in each phase, linked by a dashed line. */
export default defineSymbol({
  type: 'thermal-overload',
  pins: {
    l1: [-5, -2],
    l2: [0, -2],
    l3: [5, -2],
    t1: [-5, 2],
    t2: [0, 2],
    t3: [5, 2],
  },
  box: [-60, -20, 120, 40],
  live: ['tripped', 'heat'],
  draw: ({ live }) => (
    <>
      <rect
        x={-58}
        y={-10}
        width={116}
        height={20}
        strokeDasharray="3 2.5"
        strokeWidth={1.2}
        className={live.tripped === true ? 'sym-energized' : 'sym-body'}
      />
      {[-50, 0, 50].map((x) => (
        <path key={x} d={`M${x} -20V-5H${x + 6}V5H${x}V20`} />
      ))}
    </>
  ),
  value: (p) => `ajuste ${formatSI(num(p.setting, 3), 'A')}`,
});
