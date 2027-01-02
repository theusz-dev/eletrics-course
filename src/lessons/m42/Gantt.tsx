/*
 * A task timeline for the scheduler simulations of module 42: one lane per
 * task, 1 ms per column. Running is solid, ready-but-waiting is yellow,
 * blocked on a resource is red, idle or sleeping is empty.
 */
import type { SimResult } from './rtos';

export interface GanttProps {
  res: SimResult;
  tasks: readonly { id: string; name: string; period?: number }[];
  label: string;
  isrTimes?: readonly number[];
  from?: number;
  to?: number;
}

const LANE = 22;
const NAME_W = 112;

export default function Gantt({ res, tasks, label, isrTimes = [], from = 0, to }: GanttProps) {
  const end = to ?? res.cpu.length;
  const n = end - from;
  const px = Math.max(5, Math.min(12, 640 / n));
  const w = NAME_W + n * px + 8;
  const h = 18 + tasks.length * LANE + 18;
  const step = n > 120 ? 20 : n > 50 ? 10 : 5;
  const segs = (cells: readonly string[]) => {
    const out: { kind: string; a: number; b: number }[] = [];
    for (let t = from; t < end; t++) {
      const c = cells[t]!;
      const last = out[out.length - 1];
      if (last && last.kind === c && last.b === t) last.b = t + 1;
      else out.push({ kind: c, a: t, b: t + 1 });
    }
    return out.filter((s) => s.kind !== 'idle');
  };
  const summary = tasks
    .map(
      (t) =>
        `${t.name}: ${res.cells[t.id]!.slice(from, end).filter((c) => c === 'run').length} ms rodando`,
    )
    .join('; ');
  return (
    <div className="emb__scroll" tabIndex={0} role="region" aria-label={label}>
      <svg
        className="m42__gantt"
        viewBox={`0 0 ${w} ${h}`}
        width={w}
        role="img"
        aria-label={`${label}. ${summary}.`}
      >
        {Array.from({ length: Math.floor(n / step) + 1 }, (_, i) => from + i * step).map((t) => (
          <g key={t}>
            <line
              className="m42__grid"
              x1={NAME_W + (t - from) * px}
              x2={NAME_W + (t - from) * px}
              y1={14}
              y2={h - 16}
            />
            <text className="m42__axis" x={NAME_W + (t - from) * px} y={h - 4} textAnchor="middle">
              {t}
            </text>
          </g>
        ))}
        {isrTimes
          .filter((t) => t >= from && t < end)
          .map((t) => (
            <path
              key={`i${t}`}
              className="m42__isr"
              d={`M${NAME_W + (t - from) * px} 12 l-4 -8 h8 z`}
            />
          ))}
        {tasks.map((task, i) => {
          const y = 16 + i * LANE;
          return (
            <g key={task.id} data-lane={task.id}>
              <text className="m42__lane-name" x={4} y={y + 14}>
                {task.name}
              </text>
              {segs(res.cells[task.id]!).map((s, k) => (
                <rect
                  key={k}
                  className={`m42__${s.kind}`}
                  x={NAME_W + (s.a - from) * px}
                  y={s.kind === 'run' ? y + 3 : y + 6}
                  width={(s.b - s.a) * px}
                  height={s.kind === 'run' ? 14 : 8}
                  rx={2}
                />
              ))}
              {res.misses
                .filter((m) => m.task === task.id && task.period)
                .map((m) => {
                  const d = m.release + task.period!;
                  if (d < from || d > end) return null;
                  const x = NAME_W + (d - from) * px;
                  return (
                    <line
                      key={m.release}
                      className="m42__miss"
                      x1={x}
                      x2={x}
                      y1={y}
                      y2={y + LANE - 2}
                    />
                  );
                })}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function GanttLegend() {
  return (
    <p className="m42__legend">
      <span>
        <span className="m42__sw m42__sw--run" aria-hidden="true" />
        rodando
      </span>
      <span>
        <span className="m42__sw m42__sw--ready" aria-hidden="true" />
        pronta, esperando a CPU
      </span>
      <span>
        <span className="m42__sw m42__sw--blocked" aria-hidden="true" />
        bloqueada num recurso
      </span>
      <span>▼ interrupção</span>
      <span>
        <span
          className="m42__sw"
          style={{ background: 'var(--danger)', width: '0.2rem' }}
          aria-hidden="true"
        />
        prazo perdido
      </span>
    </p>
  );
}
