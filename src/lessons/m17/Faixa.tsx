/* A labelled range input in the course widget style (module 17 widgets). */
export default function Faixa({
  label,
  value,
  shown,
  spoken,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  /** Value as shown next to the label ("12 m"). */
  shown: string;
  /** Value as read by a screen reader; defaults to `shown`. */
  spoken?: string;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="lw__range">
      <span className="lw__range-head">
        <span>{label}</span>
        <strong className="num">{shown}</strong>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={spoken ?? shown}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}
