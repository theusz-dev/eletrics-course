import { defineSymbol, Upright } from './_kit';

/** Module on a CAN bus: a box with the two bus lines and ground. */
export default defineSymbol({
  type: 'can-node',
  pins: { canh: [3, -2], canl: [3, 2], gnd: [0, 4] },
  box: [-30, -30, 60, 70],
  live: ['dominant'],
  draw: (ctx) => (
    <>
      <path d="M20 -20H30M20 20H30M0 30V40" />
      <rect x={-30} y={-30} width={50} height={60} rx={4} className="sym-body" />
      <Upright x={-5} y={0} ctx={ctx} size={11} weight={700}>
        CAN
      </Upright>
      <Upright x={11} y={-20} ctx={ctx} size={7} className="sym-pin">
        H
      </Upright>
      <Upright x={11} y={20} ctx={ctx} size={7} className="sym-pin">
        L
      </Upright>
    </>
  ),
});
