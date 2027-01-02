/*
 * Lesson 42.1: how long the button waits in a superloop and with tasks.
 */
import { useId, useState } from 'react';
import { simulate } from './rtos';
import { LOOP_PARTS, rtosSystem, superloopWorst } from './cenarios';
import Gantt, { GanttLegend } from './Gantt';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m42.css';

export default function SuperloopOuTarefas() {
  const titleId = useId();
  const selId = useId();
  const [mode, setMode] = useState<'loop' | 'rtos'>('loop');
  const [prio, setPrio] = useState(4);
  const sys = rtosSystem(prio);
  const res = simulate(sys);
  const worst =
    mode === 'loop' ? superloopWorst() : Math.max(0, ...res.isrLatency.map((x) => x.latency)) + 1;
  const ok = worst <= 10;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Superloop ou RTOS</p>
        <h3 className="lw__title" id={titleId}>
          Quanto o botão espera
        </h3>
        <p className="lw__lead">
          O mesmo firmware: sensor, display, comunicação e um botão que precisa responder em até 10
          ms. Compare o laço principal com tarefas de um RTOS.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tabs" role="group" aria-label="Estilo">
          <button
            type="button"
            className="lw__btn"
            aria-pressed={mode === 'loop'}
            onClick={() => setMode('loop')}
          >
            Superloop
          </button>
          <button
            type="button"
            className="lw__btn"
            aria-pressed={mode === 'rtos'}
            onClick={() => setMode('rtos')}
          >
            Tarefas de um RTOS
          </button>
        </div>
        {mode === 'loop' ? (
          <div className="emb__scroll" tabIndex={0} role="region" aria-label="Uma volta do laço">
            <table className="emb__table">
              <thead>
                <tr>
                  <th scope="col">Uma volta do laço</th>
                  <th scope="col">Tempo</th>
                </tr>
              </thead>
              <tbody>
                {LOOP_PARTS.map((p) => (
                  <tr key={p.name}>
                    <td>{p.name}</td>
                    <td className="emb__num">{p.ms} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <>
            <label className="lw__field" htmlFor={selId}>
              <span className="lw__legend">Prioridade da tarefa do botão</span>
              <select id={selId} value={prio} onChange={(e) => setPrio(Number(e.target.value))}>
                <option value={4}>4: a mais alta</option>
                <option value={1}>1: abaixo de todas</option>
              </select>
            </label>
            <Gantt
              res={res}
              tasks={sys.tasks}
              label="Linha do tempo das tarefas"
              isrTimes={sys.isrs![0]!.at}
            />
            <GanttLegend />
          </>
        )}
        <div className="emb__tiles">
          <p className={`emb__tile ${ok ? 'emb__tile--ok' : 'emb__tile--danger'}`}>
            <span>Pior espera do botão</span>
            <strong data-espera={worst}>{worst} ms</strong>
          </p>
        </div>
        <p className="lw__note">
          {mode === 'loop'
            ? 'Um aperto logo depois de o laço conferir o botão espera a volta inteira: 66 ms.'
            : prio === 4
              ? 'A interrupção acorda a tarefa do botão, que tem a maior prioridade e roda na hora, interrompendo quem estiver rodando.'
              : 'Com a prioridade mais baixa, a tarefa do botão acorda e fica pronta, esperando todas as outras terminarem.'}
        </p>
      </div>
    </section>
  );
}
