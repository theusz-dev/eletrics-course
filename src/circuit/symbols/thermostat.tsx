import { defineSymbol, num, Upright } from './_kit';

/** Thermostat: NC contact worked by a bimetal, marked with the angle bracket and θ. */
export default defineSymbol({
  type: 'thermostat',
  body: 30,
  half: 14,
  live: ['closed'],
  draw: (ctx) => {
    const closed = ctx.live.closed !== false;
    return (
      <>
        <circle cx={-13} cy={0} r={2} />
        <circle cx={13} cy={0} r={2} />
        <path d={closed ? 'M-11 0H11' : 'M-11 -1L10 -9'} className="sym-blade" />
        <path d={closed ? 'M0 0V-6H4' : 'M0 -5V-11H4'} strokeWidth={1.2} />
        <Upright x={-9} y={-11} ctx={ctx} size={8}>
          θ
        </Upright>
      </>
    );
  },
  value: (p) => `${num(p.setpoint, 150).toLocaleString('pt-BR')} °C`,
});
