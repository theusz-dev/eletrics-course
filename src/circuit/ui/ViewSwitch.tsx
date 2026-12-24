/** Switches a simulation between the schematic and the same circuit on the 3D bench. */
export type SimView = 'esquema' | 'bancada';

const OPTIONS: { value: SimView; label: string; icon: string }[] = [
  { value: 'esquema', label: 'Esquema', icon: 'M2 10h3l1.5-4 3 8 3-8 1.5 4H18' },
  {
    value: 'bancada',
    label: 'Bancada 3D',
    icon: 'M10 2.5 17 6v8l-7 3.5L3 14V6zM3 6l7 3.5L17 6M10 9.5v8',
  },
];

export function ViewSwitch({
  value,
  onChange,
}: {
  value: SimView;
  onChange: (view: SimView) => void;
}) {
  return (
    <div className="sim-views" role="group" aria-label="Ver o circuito como">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
        >
          <svg
            viewBox="0 0 20 20"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d={o.icon} />
          </svg>
          {o.label}
        </button>
      ))}
    </div>
  );
}
