import { defineSymbol, Upright } from './_kit';

/** Car alternator: three-phase generator with rectifier and regulator. */
export default defineSymbol({
  type: 'alternator',
  pins: { bplus: [0, -4], lamp: [-4, -1], case: [0, 4] },
  box: [-40, -40, 66, 80],
  live: ['charging'],
  draw: (ctx) => (
    <>
      <path d="M0 -40V-24M0 24V40M-40 -10H-22" />
      <circle r={24} className="sym-body" />
      <Upright x={0} y={-8} ctx={ctx} size={14} weight={700}>
        G
      </Upright>
      <Upright x={0} y={6} ctx={ctx} size={9} weight={600}>
        3~ ⎓
      </Upright>
      <Upright x={10} y={-33} ctx={ctx} size={7} anchor="start" className="sym-pin">
        B+
      </Upright>
      <Upright x={-32} y={-17} ctx={ctx} size={7} className="sym-pin">
        L
      </Upright>
    </>
  ),
});
