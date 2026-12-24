import { defineSymbol, Upright } from './_kit';

/** Car starter: solenoid with its contact above the motor. */
export default defineSymbol({
  type: 'starter-motor',
  pins: { t30: [0, -4], t50: [-4, -1], case: [0, 4] },
  box: [-40, -40, 66, 80],
  live: ['engaged', 'rpm', 'burned'],
  draw: (ctx) => {
    const engaged = ctx.live.engaged === true;
    return (
      <>
        {/* Terminal 30, the solenoid contact and the lead down to the motor. */}
        <path d={`M0 -40V-28M0 -12V0`} />
        <circle cx={0} cy={-28} r={1.8} className="sym-fill" />
        <circle cx={0} cy={-12} r={1.8} className="sym-fill" />
        <path d={engaged ? 'M0 -28V-12' : 'M0 -28L8 -14'} />
        {/* Solenoid coil on terminal 50. */}
        <path d="M-40 -10H-26M-18 -2V30H0" />
        <rect x={-26} y={-18} width={16} height={16} rx={2} className="sym-body" />
        <path d="M-10 -10L2 -19" strokeDasharray="3 3" strokeWidth={1} />
        <circle
          cy={16}
          r={16}
          className={ctx.live.burned === true ? 'sym-body sym-danger' : 'sym-body'}
        />
        <path d="M0 32V40" />
        <Upright x={0} y={14} ctx={ctx} size={12} weight={700}>
          M
        </Upright>
        <Upright x={0} y={25} ctx={ctx} size={7}>
          partida
        </Upright>
        <Upright x={10} y={-33} ctx={ctx} size={7} anchor="start" className="sym-pin">
          30
        </Upright>
        <Upright x={-34} y={-17} ctx={ctx} size={7} className="sym-pin">
          50
        </Upright>
      </>
    );
  },
});
