/* A small line chart shared by the widgets of module 25. */
import { formatNumber } from '../m00/formato';

const X0 = 56;
const X1 = 416;
const Y0 = 212;
const Y1 = 14;

export interface Series {
  points: readonly (readonly [number, number])[];
  /** 'a' copper, 'b' foreground, 'c' dashed accent, 'area' filled copper. */
  kind: 'a' | 'b' | 'c' | 'area';
  /** Legend text. */
  name?: string;
}

export default function Plot({
  series,
  xMax,
  yMax,
  xMin = 0,
  yMin = 0,
  xLabel,
  yLabel,
  summary,
  dot,
  limits = [],
}: {
  series: readonly Series[];
  xMax: number;
  yMax: number;
  xMin?: number;
  yMin?: number;
  xLabel: string;
  yLabel: string;
  /** Text alternative of the chart. */
  summary: string;
  dot?: readonly [number, number] | undefined;
  /** Horizontal dashed lines (limits), in y units. */
  limits?: readonly number[];
}) {
  const px = (x: number) => X0 + ((x - xMin) / (xMax - xMin)) * (X1 - X0);
  const py = (y: number) =>
    Y0 - ((Math.min(yMax, Math.max(yMin, y)) - yMin) / (yMax - yMin)) * (Y0 - Y1);
  const path = (pts: Series['points']) =>
    pts.map(([x, y], i) => `${i ? 'L' : 'M'}${px(x).toFixed(1)} ${py(y).toFixed(1)}`).join('');
  const ticks = [0, 1, 2, 3, 4];
  const label = (v: number, span: number) => formatNumber(v, span < 10 ? 1 : 0);
  const named = series.filter((s) => s.name);

  return (
    <figure className="mob__figure">
      <svg className="mob__plot" viewBox="0 0 440 260" role="img" aria-label={summary}>
        {ticks.map((k) => {
          const x = xMin + ((xMax - xMin) * k) / 4;
          const y = yMin + ((yMax - yMin) * k) / 4;
          return (
            <g key={k}>
              <line x1={px(x)} x2={px(x)} y1={Y1} y2={Y0} className="mob__grid" />
              <text x={px(x)} y={Y0 + 18} textAnchor="middle" className="mob__tick">
                {label(x, xMax - xMin)}
              </text>
              <line x1={X0} x2={X1} y1={py(y)} y2={py(y)} className="mob__grid" />
              <text x={X0 - 6} y={py(y) + 4} textAnchor="end" className="mob__tick">
                {label(y, yMax - yMin)}
              </text>
            </g>
          );
        })}
        {limits.map((y) => (
          <line key={y} x1={X0} x2={X1} y1={py(y)} y2={py(y)} className="mob__limit" />
        ))}
        {series.map((s, i) =>
          s.points.length < 2 ? null : s.kind === 'area' ? (
            <path
              key={i}
              className="mob__area"
              d={`${path(s.points)}L${px(s.points.at(-1)![0])} ${py(yMin)}L${px(s.points[0]![0])} ${py(yMin)}Z`}
            />
          ) : (
            <path key={i} className={`mob__line mob__line--${s.kind}`} d={path(s.points)} />
          ),
        )}
        {dot && <circle cx={px(dot[0])} cy={py(dot[1])} r="6" className="mob__dot" />}
        <text x={(X0 + X1) / 2} y={252} textAnchor="middle" className="mob__axis">
          {xLabel}
        </text>
        <text
          x={14}
          y={(Y0 + Y1) / 2}
          textAnchor="middle"
          transform={`rotate(-90 14 ${(Y0 + Y1) / 2})`}
          className="mob__axis"
        >
          {yLabel}
        </text>
      </svg>
      {named.length > 1 && (
        <figcaption className="mob__key">
          {named.map((s) => (
            <span key={s.name}>
              <span className={`mob__swatch mob__swatch--${s.kind}`} aria-hidden="true" />
              {s.name}
            </span>
          ))}
        </figcaption>
      )}
    </figure>
  );
}
