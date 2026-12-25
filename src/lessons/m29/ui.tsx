/* Small controls shared by the widgets of module 29, on the classes of m00/widget.css. */
import { useId, type ReactNode } from 'react';
import { formatNumber } from '../m00/formato';

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  decimals = 0,
  text,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  decimals?: number;
  /** Replaces the number shown. */
  text?: string;
  onChange: (v: number) => void;
}) {
  const id = useId();
  const shown = text ?? `${formatNumber(value, decimals)}${unit ? ` ${unit}` : ''}`;
  return (
    <div className="lw__range">
      <div className="lw__range-head">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id}>{shown}</output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={shown}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

export function Choices<T extends string | number>({
  legend,
  value,
  options,
  onChange,
}: {
  legend: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  const name = useId();
  return (
    <fieldset className="lw__group">
      <legend className="lw__legend">{legend}</legend>
      <div className="lw__choices">
        {options.map((o) => (
          <label key={String(o.value)} className="lw__choice">
            <input
              type="radio"
              name={name}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
            />
            {o.label}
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
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="lw__check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

export function Readout({
  label,
  children,
  data,
}: {
  label: string;
  children: ReactNode;
  data?: string;
}) {
  return (
    <div className="m29__readout" data-readout={data}>
      <span className="lw__value-label">{label}</span>
      <span className="m29__readout-value">{children}</span>
    </div>
  );
}

export function Head({
  kicker,
  title,
  lead,
  id,
}: {
  kicker: string;
  title: string;
  lead: ReactNode;
  id: string;
}) {
  return (
    <div className="lw__head">
      <p className="lw__kicker">{kicker}</p>
      <h3 className="lw__title" id={id}>
        {title}
      </h3>
      <p className="lw__lead">{lead}</p>
    </div>
  );
}

/** An input or output LED of the PLC. */
export function IoLed({ tag, name, on }: { tag: string; name: string; on: boolean }) {
  return (
    <span className="m29__io" data-on={on ? 'true' : undefined} data-io={tag}>
      <span className="m29__io-dot" aria-hidden="true" />
      <b>{tag}</b> {name}
      <span className="lw__sr">{on ? ', ligada' : ', desligada'}</span>
    </span>
  );
}
