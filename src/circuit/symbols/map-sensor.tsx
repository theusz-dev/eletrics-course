import { defineSymbol, Upright } from './_kit';

/** Manifold pressure sensor: a membrane with its amplifier. */
export default defineSymbol({
  type: 'map-sensor',
  pins: { vcc: [0, -3], sig: [4, 0], gnd: [0, 3] },
  box: [-30, -30, 70, 60],
  draw: (ctx) => (
    <>
      <path d="M0 -30V-18M0 18V30M18 0H40" />
      <rect x={-18} y={-18} width={36} height={36} rx={3} className="sym-body" />
      {/* Vacuum port. */}
      <path d="M-30 -5H-18M-30 5H-18" />
      <Upright x={0} y={-4} ctx={ctx} size={9} weight={700}>
        MAP
      </Upright>
      <Upright x={0} y={8} ctx={ctx} size={7}>
        kPa
      </Upright>
    </>
  ),
});
