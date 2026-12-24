import { defineSymbol, Upright } from './_kit';

/** Output of the engine computer: a switch to ground inside a box. */
export default defineSymbol({
  type: 'ecu-driver',
  pins: { out: [0, -3], gnd: [0, 3] },
  box: [-28, -30, 56, 60],
  live: ['on'],
  draw: (ctx) => (
    <>
      <rect x={-24} y={-22} width={48} height={44} rx={3} className="sym-body" />
      <path d="M0 -30V-10M0 8V30" />
      <circle cy={-10} r={1.8} className="sym-fill" />
      <circle cy={8} r={1.8} className="sym-fill" />
      <path d={ctx.live.on === true ? 'M0 8V-10' : 'M0 8L-9 -7'} />
      <Upright x={13} y={0} ctx={ctx} size={8} weight={700}>
        ECU
      </Upright>
    </>
  ),
});
