import { defineSymbol, isOn, Upright } from './_kit';

/** Alarm panel: a box with the zone on the left and the siren on the right. */
export default defineSymbol({
  type: 'alarm-panel',
  pins: { z: [-5, -1], com: [-5, 1], sir: [5, -1], neg: [5, 1] },
  box: [-50, -30, 100, 60],
  live: ['status', 'alarm'],
  draw: (ctx) => {
    const alarm = ctx.live.alarm === true;
    const status = typeof ctx.live.status === 'string' ? ctx.live.status : 'normal';
    const armed = isOn(ctx.params.armed ?? true);
    return (
      <>
        <path d="M-50 -10H-38M-50 10H-38M38 -10H50M38 10H50" />
        <rect x={-38} y={-28} width={76} height={56} rx={4} className="sym-body" />
        {(
          [
            [-35, -10, 'start', 'Z1'],
            [-35, 10, 'start', 'COM'],
            [35, -10, 'end', 'SIR'],
            [35, 10, 'end', '−'],
          ] as const
        ).map(([x, y, anchor, text]) => (
          <Upright key={text} x={x} y={y} ctx={ctx} size={7} anchor={anchor} className="sym-pin">
            {text}
          </Upright>
        ))}
        <Upright x={0} y={-20} ctx={ctx} size={8} weight={700}>
          {status}
        </Upright>
        <Upright x={0} y={20} ctx={ctx} size={7}>
          {armed ? 'ativado' : 'desativado'}
        </Upright>
        <circle
          cx={0}
          cy={0}
          r={5}
          className={alarm ? 'sym-danger' : 'sym-body'}
          strokeWidth={alarm ? 4 : 1.4}
        />
      </>
    );
  },
});
