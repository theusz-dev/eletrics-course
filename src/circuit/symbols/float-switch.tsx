import { defineSymbol, isOn } from './_kit';

/** Float switch: a contact with the float hanging from the blade. */
export default defineSymbol({
  type: 'float-switch',
  body: 28,
  half: 14,
  draw: ({ params }) => {
    const nc = isOn(params.normallyClosed);
    const closed = isOn(params.raised) !== nc;
    return (
      <>
        <circle cx={-12} cy={0} r={2} className="sym-fill" />
        <circle cx={12} cy={0} r={2} className="sym-fill" />
        {nc && <path d="M12 0V8" />}
        <path
          d={closed ? (nc ? 'M-12 0L13 3' : 'M-12 0L12 0') : 'M-12 0L9 -11'}
          className="sym-blade"
        />
        <path d="M0 0V8" strokeDasharray="2.5 2" strokeWidth={1.4} />
        <circle cx={0} cy={12} r={4} className="sym-body" />
      </>
    );
  },
});
