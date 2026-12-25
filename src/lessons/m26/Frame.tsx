/* The frame, sliders, read-outs and number format shared by the widgets of module 26. */
import { useId, type ReactNode } from 'react';
import { NBSP, formatNumber } from '../m00/formato';
import '../m00/widget.css';
import './m26.css';

export const fmt = (value: number, unit: string, decimals = 0) =>
  `${formatNumber(value, decimals)}${NBSP}${unit}`;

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
    <section className="lw robo" aria-labelledby={id}>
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

export function Values({ items }: { items: readonly (readonly [string, string])[] }) {
  return (
    <div className="robo__values">
      {items.map(([label, value]) => (
        <div key={label}>
          <p className="lw__value-label">{label}</p>
          <p className="lw__value robo__value">{value}</p>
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
