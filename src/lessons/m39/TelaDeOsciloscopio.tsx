/*
 * The screen of a digital oscilloscope, shared by the M39 widgets: 10 × 8
 * divisions, up to four channels with their own volts per division and
 * position, optional threshold lines and time cursors. The traces come from
 * the pure models of each lesson, as (time, value) pairs.
 */
import { formatSI } from '../m00/formato';

export interface ScopeTrace {
  id: string;
  label: string;
  color: string;
  /** (time in s, value in the channel unit) pairs, in time order. */
  points: readonly (readonly [number, number])[];
  /** Units per division. */
  perDiv: number;
  /** Where 0 sits, in divisions from the center (positive is up). */
  zeroDiv: number;
  unit?: string;
  /** Lighter trace, for persistence (older captures). */
  faded?: boolean;
}

export interface ScopeLine {
  traceId: string;
  value: number;
  label: string;
}

export interface ScopeCursor {
  t: number;
  label: string;
}

export interface TelaDeOsciloscopioProps {
  traces: readonly ScopeTrace[];
  /** Seconds per division. */
  tDiv: number;
  /** Time at the left edge of the screen. */
  t0: number;
  lines?: readonly ScopeLine[];
  cursors?: readonly ScopeCursor[];
  label: string;
  /** Text at the bottom right (trigger, acquisition mode). */
  status?: string;
}

const W = 400;
const H = 274;
const X0 = 8;
const X1 = W - 8;
const Y0 = 8;
const Y1 = H - 42;
const DX = (X1 - X0) / 10;
const DY = (Y1 - Y0) / 8;

export default function TelaDeOsciloscopio({
  traces,
  tDiv,
  t0,
  lines = [],
  cursors = [],
  label,
  status,
}: TelaDeOsciloscopioProps) {
  const tx = (t: number) => X0 + ((t - t0) / tDiv) * DX;
  const ty = (tr: ScopeTrace, v: number) => (Y0 + Y1) / 2 - (tr.zeroDiv + v / tr.perDiv) * DY;
  const clampY = (y: number) => Math.min(Y1 + 2, Math.max(Y0 - 2, y));
  const path = (tr: ScopeTrace) => {
    let d = '';
    for (const [t, v] of tr.points) {
      const x = tx(t);
      if (x < X0 - 1 || x > X1 + 1) continue;
      d += `${d ? 'L' : 'M'}${x.toFixed(1)} ${clampY(ty(tr, v)).toFixed(1)}`;
    }
    return d;
  };
  const main = traces.filter((t) => !t.faded);
  const legend = main.map((t) => `${t.label} ${formatSI(t.perDiv, t.unit ?? 'V')}/div`);

  return (
    <figure className="m39-scope" role="img" aria-label={label}>
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <rect x="0" y="0" width={W} height={H} rx="10" className="m39-scope__bg" />
        {Array.from({ length: 11 }, (_, i) => (
          <line
            key={`v${i}`}
            x1={X0 + i * DX}
            x2={X0 + i * DX}
            y1={Y0}
            y2={Y1}
            className={i === 5 ? 'm39-scope__axis' : 'm39-scope__grid'}
          />
        ))}
        {Array.from({ length: 9 }, (_, i) => (
          <line
            key={`h${i}`}
            y1={Y0 + i * DY}
            y2={Y0 + i * DY}
            x1={X0}
            x2={X1}
            className={i === 4 ? 'm39-scope__axis' : 'm39-scope__grid'}
          />
        ))}
        {main.map((tr) => (
          <text
            key={`z${tr.id}`}
            x={X0 + 2}
            y={clampY(ty(tr, 0)) + 4}
            fill={tr.color}
            className="m39-scope__marker"
          >
            ▸
          </text>
        ))}
        {lines.map((l, i) => {
          const tr = traces.find((t) => t.id === l.traceId);
          if (!tr) return null;
          const y = clampY(ty(tr, l.value));
          return (
            <g key={`l${i}`}>
              <line x1={X0} x2={X1} y1={y} y2={y} className="m39-scope__limit" />
            </g>
          );
        })}
        {cursors.map((c, i) => {
          const x = tx(c.t);
          if (x < X0 || x > X1) return null;
          return (
            <g key={`c${i}`}>
              <line x1={x} x2={x} y1={Y0} y2={Y1} className="m39-scope__cursor" />
              <text
                x={x + (x > W / 2 ? -4 : 4)}
                y={Y0 + 14 + i * 14}
                textAnchor={x > W / 2 ? 'end' : 'start'}
                className="m39-scope__text"
              >
                {c.label}
              </text>
            </g>
          );
        })}
        {traces.map((tr) => (
          <path
            key={tr.id}
            d={path(tr)}
            fill="none"
            stroke={tr.color}
            strokeWidth={tr.faded ? 1 : 2}
            className={tr.faded ? undefined : 'm39-scope__traco'}
            strokeOpacity={tr.faded ? 0.35 : 1}
            strokeLinejoin="round"
          />
        ))}
        {lines.map((l, i) => {
          const tr = traces.find((t) => t.id === l.traceId);
          return tr ? (
            <text
              key={`lt${i}`}
              x={X1 - 4}
              y={clampY(ty(tr, l.value)) - 4}
              textAnchor="end"
              className="m39-scope__text m39-scope__text--limite"
            >
              {l.label}
            </text>
          ) : null;
        })}
        <text x={X0} y={H - 24} className="m39-scope__text">
          {legend.map((l, i) => (
            <tspan key={l} dx={i ? 14 : 0} fill={main[i]!.color}>
              {l}
            </tspan>
          ))}
        </text>
        <text x={X1} y={H - 24} textAnchor="end" className="m39-scope__text">
          {formatSI(tDiv, 's')}/div
        </text>
        {status && (
          <text x={X0} y={H - 8} className="m39-scope__text m39-scope__text--status">
            {status}
          </text>
        )}
      </svg>
    </figure>
  );
}

/** Classic scope colors, readable on the dark screen in both themes. */
export const CH1 = '#f2cc60';
export const CH2 = '#56d4dd';
export const CH3 = '#ff8fd0';
export const CH4 = '#8ddb8c';
