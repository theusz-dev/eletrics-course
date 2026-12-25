import { defineSymbol, Upright } from './_kit';

/** PLC digital input: a block with its status LED. */
export default defineSymbol({
  type: 'digital-input',
  body: 40,
  half: 12,
  live: ['on'],
  draw: (ctx) => (
    <>
      <rect x={-20} y={-12} width={40} height={24} rx={3} className="sym-body" />
      <circle
        cx={-9}
        cy={0}
        r={5}
        className={ctx.live.on === true ? 'sym-energized' : 'sym-body'}
      />
      <Upright x={8} y={0} ctx={ctx} size={10} weight={700}>
        {ctx.live.on === true ? '1' : '0'}
      </Upright>
    </>
  ),
});
