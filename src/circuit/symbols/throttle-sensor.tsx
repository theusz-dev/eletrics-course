import { Arrow, defineSymbol, num, Upright } from './_kit';

/** Throttle position sensor: a potentiometer turned by the throttle shaft. */
export default defineSymbol({
  type: 'throttle-sensor',
  pins: { vcc: [0, -3], sig: [4, 0], gnd: [0, 3] },
  box: [-22, -30, 62, 60],
  live: ['opening'],
  draw: (ctx) => {
    const opening = num(ctx.live.opening, num(ctx.params.position, 0));
    const y = 12 - 24 * opening;
    return (
      <>
        <path d="M0 -30V-18M0 18V30" />
        <rect x={-6} y={-18} width={12} height={36} className="sym-body" />
        <path d={`M40 0H22V${y}H18`} />
        <Arrow x1={18} y1={y} x2={7} y2={y} />
        <Upright x={-15} y={0} ctx={ctx} size={8} weight={700}>
          TPS
        </Upright>
      </>
    );
  },
});
