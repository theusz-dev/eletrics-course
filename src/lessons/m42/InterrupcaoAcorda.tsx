/*
 * Lesson 42.6: an interrupt hands the work to a task; the task's priority
 * decides how soon it runs.
 */
import { useId, useState } from 'react';
import { simulate } from './rtos';
import { isrSystem } from './cenarios';
import Gantt, { GanttLegend } from './Gantt';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m42.css';

export default function InterrupcaoAcorda() {
  const titleId = useId();
  const pId = useId();
  const mId = useId();
  const [prio, setPrio] = useState(3);
  const [notify, setNotify] = useState(true);
  const sys = isrSystem(prio, notify);
  const res = simulate(sys);
  const worst = Math.max(0, ...res.isrLatency.map((x) => x.latency));
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Interrupções</p>
        <h3 className="lw__title" id={titleId}>
          A interrupção acorda a tarefa certa
        </h3>
        <p className="lw__lead">
          O rádio avisa por interrupção que chegou um pacote. A interrupção só acorda o tratador; o
          trabalho de 2 ms fica na tarefa.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field" htmlFor={pId}>
            <span className="lw__legend">Prioridade do tratador</span>
            <select id={pId} value={prio} onChange={(e) => setPrio(Number(e.target.value))}>
              <option value={3}>3: acima de todas</option>
              <option value={1}>1: junto com a tela</option>
            </select>
          </label>
          <label className="lw__field" htmlFor={mId}>
            <span className="lw__legend">Como a interrupção avisa</span>
            <select
              id={mId}
              value={notify ? 'n' : 's'}
              onChange={(e) => setNotify(e.target.value === 'n')}
            >
              <option value="n">vTaskNotifyGiveFromISR</option>
              <option value="s">xSemaphoreGiveFromISR</option>
            </select>
          </label>
        </div>
        <Gantt
          res={res}
          tasks={sys.tasks}
          label="Linha do tempo do tratador do rádio"
          isrTimes={sys.isrs![0]!.at}
        />
        <GanttLegend />
        <div className="emb__tiles">
          <p className={`emb__tile ${worst > 2 ? 'emb__tile--warn' : 'emb__tile--ok'}`}>
            <span>Pior atraso entre a interrupção e o tratador</span>
            <strong data-atraso={worst}>{worst} ms</strong>
          </p>
        </div>
        <p className="lw__note">
          Os dois mecanismos dão o mesmo atraso; a notificação direta gasta menos RAM e menos
          ciclos. O que decide o atraso é a prioridade da tarefa que acorda, e o portYIELD_FROM_ISR
          no fim da interrupção.
        </p>
      </div>
    </section>
  );
}
