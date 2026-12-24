import { defineSymbol, isOn, Upright } from './_kit';

/** Emergency stop: two NF contacts moved by one mushroom actuator. */
export default defineSymbol({
  type: 'emergency-stop',
  pins: { t11: [-10, 3], t12: [-4, 3], t21: [4, 3], t22: [10, 3] },
  box: [-100, -30, 200, 60],
  live: ['closed1', 'closed2'],
  draw: (ctx) => {
    const down = isOn(ctx.params.pressed) ? 6 : 0;
    const closed1 = ctx.live.closed1 !== false;
    const closed2 = ctx.live.closed2 !== false;
    const contact = (from: number, to: number, closed: boolean) => (
      <>
        <path d={`M${from} 30V10H${from + 14}`} />
        <path d={`M${to} 30V10H${to - 14}`} />
        <circle cx={from + 14} cy={10} r={2} className="sym-fill" />
        <circle cx={to - 14} cy={10} r={2} className="sym-fill" />
        <path d={`M${from + 14} 10L${to - 14} ${closed ? 10 : 22}`} className="sym-blade" />
      </>
    );
    return (
      <>
        {contact(-100, -40, closed1)}
        {contact(40, 100, closed2)}
        {/* Mechanical link and mushroom head. */}
        <path d={`M-70 ${-6 + down}H70`} strokeDasharray="3 2.5" strokeWidth={1.3} />
        <path
          d={`M-70 ${-6 + down}V8M70 ${-6 + down}V8`}
          strokeDasharray="3 2.5"
          strokeWidth={1.3}
        />
        <path d={`M0 ${-6 + down}V${-18 + down}`} />
        <path d={`M-18 ${-18 + down}Q0 ${-36 + down} 18 ${-18 + down}Z`} className="sym-fill" />
        {[
          [-92, '11'],
          [-48, '12'],
          [48, '21'],
          [92, '22'],
        ].map(([x, n]) => (
          <Upright key={n} x={x as number} y={22} ctx={ctx} size={7} className="sym-pin">
            {n}
          </Upright>
        ))}
      </>
    );
  },
});
