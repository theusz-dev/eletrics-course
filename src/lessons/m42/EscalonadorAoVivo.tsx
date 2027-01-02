/*
 * Lesson 42.2: three periodic tasks, editable priorities and costs, and the
 * resulting timeline.
 */
import { useId, useState } from 'react';
import { simulate } from './rtos';
import { LIVE_DEFAULT, liveSystem, type LiveTask } from './cenarios';
import Gantt, { GanttLegend } from './Gantt';
import { formatNumber } from '../m00/formato';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m42.css';

export default function EscalonadorAoVivo() {
  const titleId = useId();
  const base = useId();
  const [ts, setTs] = useState<LiveTask[]>(() => LIVE_DEFAULT.map((t) => ({ ...t })));
  const [slicing, setSlicing] = useState(true);
  const [busy, setBusy] = useState(false);
  const sys = liveSystem(ts, slicing, busy);
  const res = simulate(sys);
  const set = (i: number, k: 'prio' | 'c', v: number) =>
    setTs((x) => x.map((t, j) => (j === i ? { ...t, [k]: v } : t)));
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Escalonador</p>
        <h3 className="lw__title" id={titleId}>
          O escalonador ao vivo
        </h3>
        <p className="lw__lead">
          Três tarefas periódicas. Mude prioridades e tempos e veja quem roda a cada milissegundo.
        </p>
      </div>
      <div className="lw__body">
        <div className="m42__cols">
          {ts.map((t, i) => (
            <div key={t.id} className="m42__card">
              <h4>
                {t.name} (a cada {t.period} ms)
              </h4>
              <label className="lw__field" htmlFor={`${base}-p${i}`}>
                <span className="lw__legend">Prioridade de {t.name}</span>
                <select
                  id={`${base}-p${i}`}
                  value={t.prio}
                  onChange={(e) => set(i, 'prio', Number(e.target.value))}
                >
                  {[1, 2, 3, 4].map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>
              <label className="lw__range" htmlFor={`${base}-c${i}`}>
                <span className="lw__range-head">
                  <span>Tempo de CPU de {t.name}</span>
                  <output className="emb__mono">{t.c} ms</output>
                </span>
                <input
                  id={`${base}-c${i}`}
                  type="range"
                  min={1}
                  max={Math.min(20, t.period)}
                  value={t.c}
                  onChange={(e) => set(i, 'c', Number(e.target.value))}
                />
              </label>
            </div>
          ))}
        </div>
        <label className="lw__check">
          <input type="checkbox" checked={slicing} onChange={(e) => setSlicing(e.target.checked)} />
          Fatia de tempo entre tarefas de mesma prioridade (configUSE_TIME_SLICING)
        </label>
        <label className="lw__check">
          <input type="checkbox" checked={busy} onChange={(e) => setBusy(e.target.checked)} />
          Acrescentar uma tarefa de log, prioridade 1, que nunca bloqueia
        </label>
        <Gantt res={res} tasks={sys.tasks} label="Linha do tempo do escalonador" />
        <GanttLegend />
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>CPU ocupada</span>
            <strong>{formatNumber(res.utilization * 100, 0)} %</strong>
          </p>
          <p className={`emb__tile ${res.misses.length ? 'emb__tile--danger' : 'emb__tile--ok'}`}>
            <span>Prazos perdidos</span>
            <strong data-perdidos={res.misses.length}>{res.misses.length}</strong>
          </p>
        </div>
      </div>
    </section>
  );
}
