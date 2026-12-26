/*
 * Frequency against time for the grid widgets of lessons 33.6 and 33.9:
 * one or two runs, the 60 Hz line and the first load shedding stage.
 */
import { formatNumber } from '../m00/formato';
import { F0, SHED_STAGES, type FrequencyRun } from './frequencia';
import './m33.css';

const W = 480;
const H = 220;
const X0 = 44;
const Y0 = 12;
const PW = W - X0 - 10;
const PH = H - Y0 - 30;

export function GraficoFrequencia({
  run,
  ghost,
  label,
}: {
  run: FrequencyRun;
  /** A reference run drawn dashed behind. */
  ghost?: FrequencyRun | undefined;
  label: string;
}) {
  const lowest = Math.min(run.nadir, ghost?.nadir ?? F0);
  const fMin = Math.min(59, Math.floor((lowest - 0.15) * 2) / 2);
  const fMax = 60.2;
  const tMax = run.t[run.t.length - 1]!;
  const x = (t: number) => X0 + (t / tMax) * PW;
  const y = (f: number) => Y0 + ((fMax - f) / (fMax - fMin)) * PH;
  const line = (r: FrequencyRun) =>
    r.t.map((t, i) => `${x(t).toFixed(1)},${y(r.f[i]!).toFixed(1)}`).join(' ');
  const ticks: number[] = [];
  for (let f = Math.ceil(fMin * 2) / 2; f <= fMax; f += 0.5) ticks.push(f);
  return (
    <svg className="m33__tela" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      {ticks.map((f) => (
        <g key={f}>
          <line x1={X0} x2={W - 10} y1={y(f)} y2={y(f)} className="m33__grade" />
          <text x={X0 - 4} y={y(f) + 4} textAnchor="end">
            {formatNumber(f, 1)}
          </text>
        </g>
      ))}
      {SHED_STAGES[0]! > fMin && (
        <>
          <line
            x1={X0}
            x2={W - 10}
            y1={y(SHED_STAGES[0]!)}
            y2={y(SHED_STAGES[0]!)}
            className="m33__marca"
          />
          <text x={W - 12} y={y(SHED_STAGES[0]!) - 4} textAnchor="end">
            corte de carga
          </text>
        </>
      )}
      {[0, 30, 60, 90, 120]
        .filter((t) => t <= tMax)
        .map((t) => (
          <text key={t} x={x(t)} y={H - 12} textAnchor="middle">
            {t}
          </text>
        ))}
      <text x={W - 10} y={H - 1} textAnchor="end">
        segundos
      </text>
      <text x={4} y={10}>
        Hz
      </text>
      {ghost && <polyline className="m33__curva m33__curva--b" points={line(ghost)} />}
      <polyline className="m33__curva" points={line(run)} />
    </svg>
  );
}
