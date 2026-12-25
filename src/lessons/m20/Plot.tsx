/* A small line and area chart shared by the widgets of module 20. */
import { formatNumber } from '../m00/formato';

const X0 = 56;
const X1 = 416;
const Y0 = 212;
const Y1 = 14;

export interface Series {
  points: readonly (readonly [number, number])[];
  /** 'line' copper, 'dark' foreground line, 'area' filled. */
  kind: 'line' | 'dark' | 'area';
}

export default function Plot({
  series,
  xMax,
  yMax,
  yMin = 0,
  xLabel,
  yLabel,
  summary,
  dot,
}: {
  series: readonly Series[];
  xMax: number;
  yMax: number;
  yMin?: number;
  xLabel: string;
  yLabel: string;
  /** Text alternative of the chart. */
  summary: string;
  dot?: readonly [number, number] | undefined;
}) {
  const px = (x: number) => X0 + (x / xMax) * (X1 - X0);
  const py = (y: number) => Y0 - ((y - yMin) / (yMax - yMin)) * (Y0 - Y1);
  const path = (pts: Series['points']) =>
    pts.map(([x, y], i) => `${i ? 'L' : 'M'}${px(x).toFixed(1)} ${py(y).toFixed(1)}`).join('');
  const ticks = [0, 1, 2, 3, 4];
  const label = (v: number, max: number) => formatNumber(v, max < 10 ? 1 : 0);

  return (
    <svg className="solar__plot" viewBox="0 0 440 260" role="img" aria-label={summary}>
      {ticks.map((k) => {
        const x = (xMax * k) / 4;
        const y = yMin + ((yMax - yMin) * k) / 4;
        return (
          <g key={k}>
            <line x1={px(x)} x2={px(x)} y1={Y1} y2={Y0} className="solar__grid" />
            <text x={px(x)} y={Y0 + 18} textAnchor="middle" className="solar__tick">
              {label(x, xMax)}
            </text>
            <line x1={X0} x2={X1} y1={py(y)} y2={py(y)} className="solar__grid" />
            <text x={X0 - 6} y={py(y) + 4} textAnchor="end" className="solar__tick">
              {label(y, yMax - yMin)}
            </text>
          </g>
        );
      })}
      {series.map((s, i) =>
        s.kind === 'area' ? (
          <path
            key={i}
            className="solar__area"
            d={`${path(s.points)}L${px(s.points.at(-1)![0])} ${py(0)}L${px(s.points[0]![0])} ${py(0)}Z`}
          />
        ) : (
          <path
            key={i}
            className={s.kind === 'dark' ? 'solar__line2' : 'solar__curve'}
            d={path(s.points)}
          />
        ),
      )}
      {dot && <circle cx={px(dot[0])} cy={py(dot[1])} r="6" className="solar__dot" />}
      <text x={(X0 + X1) / 2} y={252} textAnchor="middle" className="solar__axis">
        {xLabel}
      </text>
      <text
        x={14}
        y={(Y0 + Y1) / 2}
        textAnchor="middle"
        transform={`rotate(-90 14 ${(Y0 + Y1) / 2})`}
        className="solar__axis"
      >
        {yLabel}
      </text>
    </svg>
  );
}
