/* The frame, sliders, read-outs and status line shared by the widgets of module 25. */
import { useId, type ReactNode } from 'react';
import '../m00/widget.css';
import './m25.css';

export function Frame({
  title,
  lead,
  children,
}: {
  title: string;
  lead: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section className="lw mob" aria-labelledby={id}>
      <header className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 id={id} className="lw__title">
          {title}
        </h3>
        <p className="lw__lead">{lead}</p>
      </header>
      <div className="lw__body">{children}</div>
    </section>
  );
}

export function Range({
  label,
  value,
  text,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  /** The value as shown and read aloud. */
  text: string;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="lw__range">
      <span className="lw__range-head">
        <span>{label}</span>
        <strong className="num">{text}</strong>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={text}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

export function Choice<T extends string>({
  legend,
  name,
  value,
  options,
  onChange,
}: {
  legend: string;
  name: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <fieldset className="lw__group">
      <legend className="lw__legend">{legend}</legend>
      <div className="lw__choices">
        {options.map(([v, label]) => (
          <label key={v} className="lw__choice">
            <input
              type="radio"
              name={`${id}-${name}`}
              checked={value === v}
              onChange={() => onChange(v)}
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Check({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="lw__check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

export function Values({ items }: { items: readonly (readonly [string, string])[] }) {
  return (
    <div className="mob__values">
      {items.map(([label, value]) => (
        <div key={label}>
          <p className="lw__value-label">{label}</p>
          <p className="lw__value mob__value">{value}</p>
        </div>
      ))}
    </div>
  );
}

export function Status({
  tone,
  children,
}: {
  tone: 'ok' | 'warn' | 'danger';
  children: ReactNode;
}) {
  return (
    <div className={`lw__status lw__status--${tone}`}>
      <span className="lw__status-dot" aria-hidden="true" />
      <p>{children}</p>
    </div>
  );
}
