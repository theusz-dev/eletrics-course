import { defineSymbol, Upright } from './_kit';

/** Ignition coil (two windings on a core) with the spark plug gap on the right. */
export default defineSymbol({
  type: 'ignition-coil',
  pins: { t15: [-3, -2], t1: [-3, 2], t4: [3, -2], case: [3, 2] },
  box: [-30, -28, 66, 56],
  live: ['sparking'],
  draw: (ctx) => (
    <>
      <path d="M-30 -20H-9M-30 20H-9M9 -20H30M9 20H30" />
      {/* Primary and secondary windings around the core. */}
      <path d="M-9 -20a5 5 0 0 1 0 10a5 5 0 0 1 0 10a5 5 0 0 1 0 10a5 5 0 0 1 0 10" />
      <path d="M9 -20a5 5 0 0 0 0 10a5 5 0 0 0 0 10a5 5 0 0 0 0 10a5 5 0 0 0 0 10" />
      <path d="M-2 -20V20M2 -20V20" />
      {/* Spark gap between terminal 4 and ground. */}
      <path d="M26 -20V-5M26 5V20" />
      <circle cx={26} cy={-5} r={1.8} className="sym-fill" />
      <circle cx={26} cy={5} r={1.8} className="sym-fill" />
      {ctx.live.sparking === true && <path d="M26 -4L22 -1L30 1L26 4" className="sym-danger" />}
      <Upright x={-24} y={-27} ctx={ctx} size={7} className="sym-pin">
        15
      </Upright>
      <Upright x={-24} y={27} ctx={ctx} size={7} className="sym-pin">
        1
      </Upright>
      <Upright x={20} y={-27} ctx={ctx} size={7} className="sym-pin">
        4
      </Upright>
    </>
  ),
});
