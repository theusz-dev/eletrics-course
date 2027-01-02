/*
 * Lesson 42.5: priority inversion with and without priority inheritance.
 */
import { useId, useState } from 'react';
import { simulate } from './rtos';
import { inversionSystem } from './cenarios';
import Gantt, { GanttLegend } from './Gantt';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m42.css';

export default function InversaoDePrioridade() {
  const titleId = useId();
  const [inherit, setInherit] = useState(false);
  const sys = inversionSystem(inherit);
  const res = simulate(sys);
  const r = res.responses.alta![0] ?? 0;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Mutex</p>
        <h3 className="lw__title" id={titleId}>
          Inversão de prioridade
        </h3>
        <p className="lw__lead">
          A tarefa baixa pega o mutex do SPI. A alta chega em 2 ms e precisa do mesmo SPI. A média
          chega em 3 ms, não usa o SPI e tem 12 ms de trabalho.
        </p>
      </div>
      <div className="lw__body">
        <label className="lw__check">
          <input type="checkbox" checked={inherit} onChange={(e) => setInherit(e.target.checked)} />
          Mutex com herança de prioridade (xSemaphoreCreateMutex, em vez de um semáforo binário)
        </label>
        <Gantt res={res} tasks={sys.tasks} label="Linha do tempo da inversão de prioridade" />
        <GanttLegend />
        <div className="emb__tiles">
          <p className={`emb__tile ${r > 6 ? 'emb__tile--danger' : 'emb__tile--ok'}`}>
            <span>Tempo de resposta da tarefa alta</span>
            <strong data-resposta={r}>{r} ms</strong>
          </p>
        </div>
        <p className="lw__note" aria-live="polite">
          {inherit
            ? 'Quando a alta bloqueia no mutex, a baixa herda a prioridade 3. A média não consegue passar na frente, a baixa termina e solta o SPI, e a alta entra logo depois.'
            : 'A alta espera a baixa soltar o SPI. Mas a média, que nem usa o SPI, interrompe a baixa: na prática, a alta espera a média inteira. É a inversão.'}
        </p>
      </div>
    </section>
  );
}
