import { defineSymbol, Upright } from './_kit';

const TOP: [number, string][] = [
  [-100, 'S11'],
  [-40, 'S12'],
  [40, 'S21'],
  [100, 'S22'],
];
const BOTTOM: [number, string][] = [
  [-100, 'A1'],
  [-40, 'A2'],
  [40, 'Y1'],
  [100, 'Y2'],
];

/** Safety relay: channels on top, supply and reset loop below, three status lamps inside. */
export default defineSymbol({
  type: 'safety-relay',
  pins: {
    s11: [-10, -6],
    s12: [-4, -6],
    s21: [4, -6],
    s22: [10, -6],
    a1: [-10, 6],
    a2: [-4, 6],
    y1: [4, 6],
    y2: [10, 6],
  },
  box: [-112, -60, 224, 120],
  live: ['channel1', 'channel2', 'armed', 'fault'],
  draw: (ctx) => {
    const lamps: [number, string, boolean][] = [
      [-60, 'canal 1', ctx.live.channel1 === true],
      [-20, 'canal 2', ctx.live.channel2 === true],
      [20, 'saída', ctx.live.armed === true],
      [60, 'falha', ctx.live.fault === true],
    ];
    return (
      <>
        <rect x={-112} y={-45} width={224} height={90} rx={5} className="sym-body" />
        {TOP.map(([x, n]) => (
          <g key={n}>
            <path d={`M${x} -60V-45`} />
            <Upright x={x} y={-36} ctx={ctx} size={8} className="sym-pin">
              {n}
            </Upright>
          </g>
        ))}
        {BOTTOM.map(([x, n]) => (
          <g key={n}>
            <path d={`M${x} 45V60`} />
            <Upright x={x} y={36} ctx={ctx} size={8} className="sym-pin">
              {n}
            </Upright>
          </g>
        ))}
        {lamps.map(([x, label, on]) => (
          <g key={label}>
            <circle cx={x} cy={-9} r={7} className={on ? 'sym-energized' : 'sym-body'} />
            <Upright x={x} y={8} ctx={ctx} size={8}>
              {label}
            </Upright>
          </g>
        ))}
      </>
    );
  },
});
