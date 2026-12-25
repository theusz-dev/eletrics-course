import { defineSymbol } from './_kit';

/** Fuel injector: a solenoid coil with its nozzle and spray. */
export default defineSymbol({
  type: 'fuel-injector',
  body: 40,
  half: 14,
  live: ['open'],
  draw: (ctx) => (
    <>
      <rect x={-20} y={-10} width={40} height={20} rx={2} className="sym-body" />
      <path d="M-15 4a5 5 0 0 1 10 0a5 5 0 0 1 10 0a5 5 0 0 1 10 0" />
      <path d="M-5 10L-2 16H2L5 10" />
      {ctx.live.open === true && <path d="M0 18V26M-3 18L-8 25M3 18L8 25" strokeWidth={1} />}
    </>
  ),
});
