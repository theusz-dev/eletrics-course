import { defineSymbol, Upright } from './_kit';

const SOURCE_Y = [-120, -60, 0, 60, 120];
const OUTPUT_Y = [-90, -30, 30, 90];

/** Terminal strip: the chosen wires are drawn from the left terminals to the right ones. */
export default defineSymbol({
  type: 'terminal-patch',
  pins: {
    s1: [-6, -12],
    s2: [-6, -6],
    s3: [-6, 0],
    s4: [-6, 6],
    s5: [-6, 12],
    i0: [6, -9],
    i1: [6, -3],
    i2: [6, 3],
    i3: [6, 9],
  },
  box: [-60, -135, 120, 270],
  draw: (ctx) => (
    <>
      <rect x={-46} y={-135} width={92} height={270} rx={4} className="sym-body" />
      {SOURCE_Y.map((y, k) => (
        <g key={y}>
          <path d={`M-60 ${y}H-34`} />
          <circle cx={-34} cy={y} r={2.5} className="sym-fill" />
          <Upright x={-34} y={y - 10} ctx={ctx} size={8} className="sym-pin">
            {String(k + 1)}
          </Upright>
        </g>
      ))}
      {OUTPUT_Y.map((y, k) => {
        const source = Number(ctx.params[`i${k}`]);
        return (
          <g key={y}>
            <path d={`M34 ${y}H60`} />
            <circle cx={34} cy={y} r={2.5} className="sym-fill" />
            <Upright x={34} y={y - 10} ctx={ctx} size={8} className="sym-pin">
              {`I${k}`}
            </Upright>
            {source > 0 && (
              <path d={`M-34 ${SOURCE_Y[source - 1]}L34 ${y}`} className="sym-blade" />
            )}
          </g>
        );
      })}
    </>
  ),
});
