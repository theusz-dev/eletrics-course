/*
 * Lesson 42.3: periodic tasks, utilization, the rate monotonic bound and
 * deadline misses.
 */
import { useId, useState } from 'react';
import { rmBound, simulate, utilizationOf } from './rtos';
import { PERIODIC_DEFAULT, periodicSystem, type PeriodicSpec } from './cenarios';
import Gantt, { GanttLegend } from './Gantt';
import { formatNumber } from '../m00/formato';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m42.css';

const PERIODS = [5, 8, 10, 12, 20, 25];

export default function PrazosEUtilizacao() {
  const titleId = useId();
  const base = useId();
  const [ts, setTs] = useState<PeriodicSpec[]>(() => PERIODIC_DEFAULT.map((t) => ({ ...t })));
  const [rm, setRm] = useState(true);
  const sys = periodicSystem(ts, rm);
  const res = simulate(sys);
  const u = utilizationOf(ts);
  const bound = rmBound(ts.length);
  const set = (i: number, k: 'period' | 'c', v: number) =>
    setTs((x) =>
      x.map((t, j) =>
        j !== i ? t : k === 'period' ? { ...t, period: v, c: Math.min(t.c, v) } : { ...t, c: v },
      ),
    );
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Tempo real</p>
        <h3 className="lw__title" id={titleId}>
          Prazos, utilização e taxa monotônica
        </h3>
        <p className="lw__lead">
          Cada tarefa precisa terminar antes da próxima ativação. Aumente os tempos e veja quando os
          prazos começam a ser perdidos.
        </p>
      </div>
      <div className="lw__body">
        <div className="m42__cols">
          {ts.map((t, i) => (
            <div key={t.id} className="m42__card">
              <h4>{t.name}</h4>
              <label className="lw__field" htmlFor={`${base}-t${i}`}>
                <span className="lw__legend">Período de {t.name}</span>
                <select
                  id={`${base}-t${i}`}
                  value={t.period}
                  onChange={(e) => set(i, 'period', Number(e.target.value))}
                >
                  {PERIODS.map((p) => (
                    <option key={p} value={p}>
                      {p} ms
                    </option>
                  ))}
                </select>
              </label>
              <label className="lw__range" htmlFor={`${base}-c${i}`}>
                <span className="lw__range-head">
                  <span>Tempo de pior caso de {t.name}</span>
                  <output className="emb__mono">{t.c} ms</output>
                </span>
                <input
                  id={`${base}-c${i}`}
                  type="range"
                  min={1}
                  max={t.period}
                  value={t.c}
                  onChange={(e) => set(i, 'c', Number(e.target.value))}
                />
              </label>
            </div>
          ))}
        </div>
        <label className="lw__check">
          <input type="checkbox" checked={rm} onChange={(e) => setRm(e.target.checked)} />
          Prioridade por taxa monotônica (período menor, prioridade maior)
        </label>
        <div className="emb__tiles">
          <p
            className={`emb__tile ${u > 1 ? 'emb__tile--danger' : u > bound ? 'emb__tile--warn' : 'emb__tile--ok'}`}
          >
            <span>Utilização</span>
            <strong data-utilizacao={Math.round(u * 100)}>{formatNumber(u * 100, 0)} %</strong>
          </p>
          <p className="emb__tile">
            <span>Limite garantido para {ts.length} tarefas</span>
            <strong>{formatNumber(bound * 100, 1)} %</strong>
          </p>
          <p className={`emb__tile ${res.misses.length ? 'emb__tile--danger' : 'emb__tile--ok'}`}>
            <span>Prazos perdidos em 60 ms</span>
            <strong data-perdidos={res.misses.length}>{res.misses.length}</strong>
          </p>
        </div>
        <Gantt
          res={res}
          tasks={sys.tasks.map((t) => ({
            id: t.id,
            name: `${t.name} (${t.prio})`,
            period: t.period,
          }))}
          label="Linha do tempo das tarefas periódicas"
        />
        <GanttLegend />
      </div>
    </section>
  );
}
