/*
 * A task timeline for the scheduler simulations of module 42: one lane per
 * task, 1 ms per column. Running is solid, ready-but-waiting is yellow,
 * blocked on a resource is red, idle or sleeping is empty. Each lane has its
 * own color; pointing at the chart reads out who has the CPU at that instant.
 */
import { useState, type PointerEvent } from 'react';
import type { SimResult } from './rtos';

export interface GanttProps {
  res: SimResult;
  tasks: readonly { id: string; name: string; period?: number }[];
  label: string;
  isrTimes?: readonly number[];
  from?: number;
  to?: number;
}

const LANE = 26;
const COLORS = 6;

export default function Gantt({ res, tasks, label, isrTimes = [], from = 0, to }: GanttProps) {
  const end = to ?? res.cpu.length;
  const n = end - from;
  const [at, setAt] = useState<number | null>(null);
  // Names are 11 px monospace, about 6.7 px per character.
  const NAME_W = Math.max(96, Math.max(...tasks.map((t) => t.name.length)) * 6.7 + 30);
  const px = Math.max(5, Math.min(14, (620 - NAME_W) / n));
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
  const t = at !== null && at >= from && at < end ? at : null;
  const inState = (kind: string) =>
    t === null ? [] : tasks.filter((k) => res.cells[k.id]![t] === kind).map((k) => k.name);
  const running = inState('run');
  const ready = inState('ready');
  const blocked = inState('blocked');
  const point = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * w - NAME_W;
    setAt(x < 0 ? null : from + Math.floor(x / px));
  };
  return (
    <div className="m42__chart">
      <div className="emb__scroll" tabIndex={0} role="region" aria-label={label}>
        <svg
          className="m42__gantt"
          viewBox={`0 0 ${w} ${h}`}
          width={w}
          role="img"
          aria-label={`${label}. ${summary}.`}
          onPointerMove={point}
          onPointerDown={point}
          onPointerLeave={(e) => e.pointerType === 'mouse' && setAt(null)}
        >
          <defs>
            <pattern
              id="m42-espera"
              width="6"
              height="6"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="6" height="6" className="m42__ready-bg" />
              <rect width="2" height="6" className="m42__ready-fg" />
            </pattern>
          </defs>
          {tasks.map((task, i) => (
            <rect
              key={task.id}
              className="m42__lane"
              x={0}
              y={16 + i * LANE}
              width={w}
              height={LANE - 3}
              rx={5}
            />
          ))}
          {Array.from({ length: Math.floor(n / step) + 1 }, (_, i) => from + i * step).map((t) => (
            <g key={t}>
              <line
                className="m42__grid"
                x1={NAME_W + (t - from) * px}
                x2={NAME_W + (t - from) * px}
                y1={14}
                y2={h - 16}
              />
              <text
                className="m42__axis"
                x={NAME_W + (t - from) * px}
                y={h - 4}
                textAnchor="middle"
              >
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
              <g key={task.id} data-lane={task.id} data-cor={i % COLORS}>
                <rect className="m42__chip" x={5} y={y + 7} width={8} height={8} rx={2} />
                <text className="m42__lane-name" x={18} y={y + 15}>
                  {task.name}
                </text>
                {segs(res.cells[task.id]!).map((s, k) => (
                  <rect
                    key={k}
                    className={`m42__${s.kind}`}
                    x={NAME_W + (s.a - from) * px}
                    y={s.kind === 'run' ? y + 2 : y + 7}
                    width={(s.b - s.a) * px}
                    height={s.kind === 'run' ? 19 : 9}
                    rx={s.kind === 'run' ? 3 : 2}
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
                        y2={y + LANE - 3}
                      />
                    );
                  })}
              </g>
            );
          })}
          {t !== null && (
            <rect
              className="m42__cursor"
              x={NAME_W + (t - from) * px}
              y={14}
              width={px}
              height={h - 30}
              rx={2}
            />
          )}
        </svg>
      </div>
      <p className="m42__leitura" aria-hidden="true">
        {t === null ? (
          'Passe o cursor ou toque na linha do tempo para ler um instante.'
        ) : (
          <>
            <strong>{t} ms</strong> {running.length ? `roda: ${running.join(', ')}` : 'CPU livre'}
            {ready.length > 0 && ` · esperando a CPU: ${ready.join(', ')}`}
            {blocked.length > 0 && ` · bloqueada: ${blocked.join(', ')}`}
          </>
        )}
      </p>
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
