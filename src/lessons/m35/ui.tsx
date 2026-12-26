/* Small controls shared by the module 35 widgets. */
import type { ReactNode } from 'react';

export function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  children,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  /** The value as the student reads it. */
  children: ReactNode;
}) {
  return (
    <label className="lw__group">
      <span className="lw__legend">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <output>{children}</output>
    </label>
  );
}

export function Select<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <label className="lw__field">
      <span className="lw__legend">{label}</span>
      <select
        value={String(value)}
        onChange={(e) => {
          const hit = options.find((o) => String(o.value) === e.target.value);
          if (hit) onChange(hit.value);
        }}
      >
        {options.map((o) => (
          <option key={String(o.value)} value={String(o.value)}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Numero({
  label,
  children,
  data,
}: {
  label: string;
  children: ReactNode;
  data?: string;
}) {
  return (
    <p className="m35__numero">
      <span>{label}</span>
      <strong {...(data ? { [`data-${data}`]: '' } : {})}>{children}</strong>
    </p>
  );
}

/** "1,2 × 10¹⁵" */
export function sci(v: number, digits = 1): string {
  if (v === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(v)));
  const m = v / 10 ** e;
  const sup = String(e)
    .split('')
    .map((c) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)])
    .join('');
  const mant = m.toFixed(digits).replace('.', ',').replace(/,0+$/, '');
  return mant === '1' ? `10${sup}` : `${mant} × 10${sup}`;
}
