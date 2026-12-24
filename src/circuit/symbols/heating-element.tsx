import { formatSI } from '../format';
import { defineSymbol, isBurned, num } from './_kit';

/** IEC heating element: resistor rectangle divided by cross lines. */
export default defineSymbol({
  type: 'heating-element',
  body: 36,
  half: 8,
  live: ['burned', 'power'],
  draw: ({ live, params }) => {
    const burned = isBurned(live) || params.fault === 'open';
    const hot = !burned && num(live.power as number, 0) > 1;
    return (
      <>
        <rect
          x={-18}
          y={-6}
          width={36}
          height={12}
          rx={1}
          className={burned ? 'sym-burned' : hot ? 'sym-energized' : 'sym-body'}
        />
        <path d="M-9 -6V6M0 -6V6M9 -6V6" strokeWidth={1.2} />
      </>
    );
  },
  value: (p) => formatSI(num(p.power, 1200), 'W'),
});
