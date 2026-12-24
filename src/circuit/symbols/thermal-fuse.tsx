import { defineSymbol, num, Upright } from './_kit';

/** Thermal fuse: the fuse rectangle marked with θ; the line breaks when it opens. */
export default defineSymbol({
  type: 'thermal-fuse',
  body: 30,
  half: 12,
  live: ['blown'],
  draw: (ctx) => {
    const blown = ctx.live.blown === true;
    return (
      <>
        <rect
          x={-15}
          y={-5}
          width={30}
          height={10}
          rx={1}
          className={blown ? 'sym-burned' : 'sym-body'}
        />
        <path d={blown ? 'M-15 0H-4M4 0H15' : 'M-15 0H15'} />
        {blown && <path d="M-4 0L-2 -3M4 0L2 3" className="sym-danger" strokeWidth={1.4} />}
        <Upright x={0} y={-11} ctx={ctx} size={8}>
          θ
        </Upright>
      </>
    );
  },
  value: (p) => `${num(p.cutoff, 240).toLocaleString('pt-BR')} °C`,
});
