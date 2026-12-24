import { formatSI } from '../format';
import { defineSymbol, isBurned, num } from './_kit';

/** Loudspeaker: the driver box and its cone. */
export default defineSymbol({
  type: 'loudspeaker',
  body: 20,
  half: 20,
  live: ['burned', 'damaged'],
  draw: ({ live }) => {
    const body = isBurned(live) ? 'sym-burned' : 'sym-body';
    return (
      <>
        <rect x={-10} y={-5} width={20} height={9} className={body} />
        <path d="M-10 -5L-18 -18H18L10 -5Z" className={body} />
      </>
    );
  },
  value: (p) => `${formatSI(num(p.impedance, 8), 'Ω')} · ${formatSI(num(p.power, 10), 'W')}`,
});
