import { defineSymbol, Upright } from './_kit';

/** Crankshaft speed sensor facing its toothed wheel; three pins only for the Hall type. */
export default defineSymbol({
  type: 'crank-sensor',
  box: [-28, -30, 68, 60],
  draw: (ctx) => {
    const hall = 'vcc' in ctx.pins;
    return (
      <>
        {hall && <path d="M0 -30V-18" />}
        <path d="M0 18V30M18 0H40" />
        <rect x={-18} y={-18} width={36} height={36} rx={3} className="sym-body" />
        {/* Toothed wheel edge. */}
        <path d="M-28 -18H-22V-10H-28V-4H-22V4H-28V10H-22V18H-28" strokeWidth={1.2} />
        <Upright x={0} y={-4} ctx={ctx} size={9} weight={700}>
          {hall ? 'HALL' : 'IND'}
        </Upright>
        <Upright x={0} y={8} ctx={ctx} size={7}>
          rotação
        </Upright>
      </>
    );
  },
});
