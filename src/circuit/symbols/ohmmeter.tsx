import { formatSI } from '../format';
import { defineSymbol, Upright } from './_kit';

/** Ohmmeter: the meter circle with Ω and, running, the reading under it. */
export default defineSymbol({
  type: 'ohmmeter',
  body: 28,
  half: 14,
  live: ['resistance', 'overload', 'invalid'],
  draw: (ctx) => {
    const { resistance, overload, invalid } = ctx.live;
    const text =
      invalid === true
        ? 'com tensão'
        : overload === true
          ? 'OL'
          : typeof resistance === 'number'
            ? formatSI(resistance, 'Ω', { digits: 3 })
            : '';
    return (
      <>
        <circle r={14} className="sym-body" />
        <Upright x={0} y={0} ctx={ctx} size={13} weight={700}>
          Ω
        </Upright>
        {text && (
          <Upright x={0} y={24} ctx={ctx} size={10} weight={700}>
            {text}
          </Upright>
        )}
      </>
    );
  },
});
