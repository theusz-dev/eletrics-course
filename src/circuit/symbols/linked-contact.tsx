import { defineSymbol, isOn, Upright } from './_kit';

/** Contact moved by another device, drawn as in control diagrams, with its terminal numbers. */
export default defineSymbol({
  type: 'linked-contact',
  body: 28,
  half: 12,
  live: ['closed'],
  draw: (ctx) => {
    const nc = isOn(ctx.params.normallyClosed);
    const closed = typeof ctx.live.closed === 'boolean' ? ctx.live.closed : nc;
    const [first, second] = String(ctx.params.numbers ?? '').split('-');
    return (
      <>
        <circle cx={-12} cy={0} r={2} className="sym-fill" />
        <circle cx={12} cy={0} r={2} className="sym-fill" />
        {/* NF: the blade rests on a stop below the line; NA: it rests away from it. */}
        {nc && <path d="M12 0V8" />}
        <path
          d={closed ? (nc ? 'M-12 0L13 3' : 'M-12 0L12 0') : 'M-12 0L9 -11'}
          className="sym-blade"
        />
        {first && (
          <Upright x={-12} y={11} ctx={ctx} size={7} className="sym-pin">
            {first}
          </Upright>
        )}
        {second && (
          <Upright x={12} y={second ? 15 : 11} ctx={ctx} size={7} className="sym-pin">
            {second}
          </Upright>
        )}
      </>
    );
  },
});
