/**
 * The student's hands on a part: sliders, switches and choices for its
 * parameters, described by `meta.controls`. Used under every 3D view in the
 * lessons and in the parts gallery.
 */
import { useId, type ReactNode } from 'react';
import type { PartControl, PartProps } from '../types';

export function PartControls({
  controls,
  values,
  onChange,
}: {
  controls: Record<string, PartControl>;
  values: PartProps;
  onChange: (name: string, value: string | number | boolean) => void;
}) {
  return (
    <div className="m3d__controls">
      {Object.entries(controls).map(([name, control]) => (
        <ControlField
          key={name}
          name={name}
          control={control}
          value={values[name]}
          onChange={(value) => onChange(name, value)}
        />
      ))}
    </div>
  );
}

function ControlField({
  name,
  control,
  value,
  onChange,
}: {
  name: string;
  control: PartControl;
  value: PartProps[string];
  onChange: (value: string | number | boolean) => void;
}) {
  const id = `${useId()}-${name}`;
  let field: ReactNode;
  switch (control.kind) {
    case 'toggle':
      return (
        <label className="m3d__check" htmlFor={id}>
          <input
            id={id}
            type="checkbox"
            checked={!!value}
            onChange={(e) => onChange(e.target.checked)}
          />
          {control.label}
        </label>
      );
    case 'select':
      field = (
        <select
          id={id}
          value={String(value)}
          onChange={(e) => {
            const option = control.options.find((o) => String(o.value) === e.target.value);
            onChange(option?.value ?? e.target.value);
          }}
        >
          {control.options.map((o) => (
            <option key={String(o.value)} value={String(o.value)}>
              {o.label}
            </option>
          ))}
        </select>
      );
      break;
    case 'text':
      field = (
        <input
          id={id}
          type="text"
          value={String(value ?? '')}
          maxLength={control.maxLength}
          onChange={(e) => onChange(e.target.value)}
        />
      );
      break;
    case 'number': {
      const n = Number(value);
      const toSlider = (v: number) => (control.log ? Math.log10(Math.max(v, control.min)) : v);
      const fromSlider = (v: number) => {
        if (!control.log) return v;
        const raw = 10 ** v;
        const magnitude = 10 ** Math.floor(Math.log10(raw));
        return (Math.round((raw / magnitude) * 10) / 10) * magnitude;
      };
      field = (
        <span className="m3d__number">
          <input
            id={id}
            type="range"
            min={toSlider(control.min)}
            max={toSlider(control.max)}
            step={control.log ? 0.01 : (control.step ?? (control.max - control.min) / 100)}
            value={toSlider(n)}
            onChange={(e) => onChange(fromSlider(Number(e.target.value)))}
          />
          <input
            type="number"
            aria-label={`${control.label} (valor)`}
            value={Number.isFinite(n) ? n : 0}
            min={control.min}
            max={control.max}
            step="any"
            onChange={(e) => onChange(Number(e.target.value))}
          />
          {control.unit && <span className="m3d__unit">{control.unit}</span>}
        </span>
      );
      break;
    }
  }
  return (
    <div className="m3d__field">
      <label htmlFor={id}>{control.label}</label>
      {field}
    </div>
  );
}
