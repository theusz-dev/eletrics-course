import { defineSymbol, Upright } from './_kit';

const SHORT: Record<string, string> = {
  indutivo: 'indutivo',
  capacitivo: 'capacitivo',
  optico: 'óptico',
};

/** Three-wire sensor: brown (+) and blue (0 V) on the left, black output on the right. */
export default defineSymbol({
  type: 'proximity-sensor',
  pins: { brown: [-6, -2], blue: [-6, 2], black: [6, 0] },
  box: [-60, -28, 120, 56],
  live: ['powered', 'detecting'],
  draw: (ctx) => (
    <>
      <path d="M-60 -20H-42M-60 20H-42M42 0H60" />
      <rect
        x={-42}
        y={-28}
        width={84}
        height={56}
        rx={4}
        className={ctx.live.detecting === true ? 'sym-energized' : 'sym-body'}
      />
      <Upright x={-32} y={-20} ctx={ctx} size={8} className="sym-pin">
        BN
      </Upright>
      <Upright x={-32} y={20} ctx={ctx} size={8} className="sym-pin">
        BU
      </Upright>
      <Upright x={31} y={0} ctx={ctx} size={8} className="sym-pin">
        BK
      </Upright>
      <Upright x={-2} y={-6} ctx={ctx} size={9}>
        {SHORT[String(ctx.params.kind)] ?? ''}
      </Upright>
      <Upright x={-2} y={8} ctx={ctx} size={10} weight={700}>
        {String(ctx.params.output).toUpperCase()}
      </Upright>
    </>
  ),
});
