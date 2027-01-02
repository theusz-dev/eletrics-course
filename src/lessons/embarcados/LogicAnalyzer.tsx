/*
 * A logic analyzer screen shared by the embedded systems track: one row per
 * digital channel, drawn as a square wave, with protocol annotations above
 * the rows the way an analyzer's decoder shows them. Scrolls sideways on
 * narrow screens.
 */
import type { Annotation, Trace } from './logica';
import { formatSI } from '../m00/formato';

export interface LogicAnalyzerProps {
  traces: readonly Trace[];
  annotations?: readonly Annotation[];
  /** Seconds per sample, for the time ruler. */
  dt: number;
  label: string;
  /** Pixels per sample before scaling. */
  scale?: number;
}

const ROW = 46;
const LEFT = 52;
const WAVE = 18;

export default function LogicAnalyzer({
  traces,
  annotations = [],
  dt,
  label,
  scale = 3,
}: LogicAnalyzerProps) {
  const n = Math.max(1, ...traces.map((t) => t.samples.length));
  const width = LEFT + n * scale + 8;
  const height = traces.length * ROW + 24;
  const x = (i: number) => LEFT + i * scale;
  const ticks = 6;
  return (
    <div
      className="emb__scroll emb__la"
      tabIndex={0}
      role="region"
      aria-label={`${label} (role para o lado se precisar)`}
    >
      <svg
        className="emb__la-svg"
        viewBox={`0 0 ${width} ${height}`}
        width={Math.max(width, 480)}
        role="img"
        aria-label={`${label}. ${annotations.map((a) => a.label).join(', ')}`}
      >
        {traces.map((t, r) => {
          const y0 = r * ROW + 20;
          const hi = y0 + 4;
          const lo = y0 + 4 + WAVE;
          let d = '';
          t.samples.forEach((v, i) => {
            const y = v ? hi : lo;
            d += i === 0 ? `M${x(0)} ${y}` : ` L${x(i)} ${y}`;
            d += ` L${x(i + 1)} ${y}`;
          });
          return (
            <g key={t.name}>
              <text className="emb__la-name" x={4} y={lo - 2}>
                {t.name}
              </text>
              <line className="emb__la-base" x1={LEFT} x2={width - 8} y1={lo + 6} y2={lo + 6} />
              <path className="emb__la-wave" d={d} />
            </g>
          );
        })}
        {annotations.map((a, i) => {
          const y0 = a.channel * ROW + 2;
          const w = Math.max(4, x(a.end) - x(a.start) - 2);
          return (
            <g key={i} className={`emb__la-note emb__la-note--${a.kind}`}>
              <rect x={x(a.start) + 1} y={y0} width={w} height={14} rx={3} />
              <text x={x(a.start) + 1 + w / 2} y={y0 + 11} textAnchor="middle">
                {a.label}
              </text>
            </g>
          );
        })}
        {Array.from({ length: ticks + 1 }, (_, k) => {
          const i = Math.round((n * k) / ticks);
          return (
            <text
              key={k}
              className="emb__la-name"
              x={x(i)}
              y={height - 4}
              textAnchor={k === 0 ? 'start' : k === ticks ? 'end' : 'middle'}
            >
              {formatSI(i * dt, 's', 2)}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
