import { defineSymbol, Upright } from './_kit';

/** Narrow-band oxygen sensor: a source in the exhaust, λ. */
export default defineSymbol({
  type: 'lambda-sensor',
  body: 36,
  half: 18,
  draw: (ctx) => (
    <>
      <circle r={18} className="sym-body" />
      <Upright x={0} y={0} ctx={ctx} size={17} weight={700}>
        λ
      </Upright>
      <Upright x={-24} y={-10} ctx={ctx} size={10}>
        +
      </Upright>
    </>
  ),
});
