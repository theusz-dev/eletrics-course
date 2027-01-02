/*
 * Lesson 42.4: a queue between the sensor task and the flash writer, with a
 * sector erase that holds the writer's priority level for 45 ms.
 */
import { useId, useState } from 'react';
import { simulate } from './rtos';
import { queueSystem } from './cenarios';
import Gantt, { GanttLegend } from './Gantt';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m42.css';

export default function FilaEntreTarefas() {
  const titleId = useId();
  const capId = useId();
  const [cap, setCap] = useState(2);
  const [block, setBlock] = useState(false);
  const sys = queueSystem(cap, 3, block, 100);
  const res = simulate(sys);
  const drops = res.drops.medidas ?? 0;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Filas</p>
        <h3 className="lw__title" id={titleId}>
          Uma fila entre o sensor e a gravação
        </h3>
        <p className="lw__lead">
          O sensor manda uma medida a cada 10 ms. A gravação leva 3 ms por medida, mas uma vez por
          ciclo a tarefa de manutenção apaga um setor da flash por 45 ms, na mesma prioridade.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field" htmlFor={capId}>
            <span className="lw__legend">Tamanho da fila</span>
            <select id={capId} value={cap} onChange={(e) => setCap(Number(e.target.value))}>
              {[1, 2, 4, 8].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'posição' : 'posições'}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__check">
            <input type="checkbox" checked={block} onChange={(e) => setBlock(e.target.checked)} />O
            sensor espera até 5 ms por uma vaga (em vez de descartar na hora)
          </label>
        </div>
        <Gantt
          res={res}
          tasks={sys.tasks}
          label="Linha do tempo do sensor, da gravação e do apagamento"
        />
        <GanttLegend />
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Maior ocupação da fila</span>
            <strong data-ocupacao={res.maxQueue.medidas}>
              {res.maxQueue.medidas} de {cap}
            </strong>
          </p>
          <p className={`emb__tile ${drops ? 'emb__tile--danger' : 'emb__tile--ok'}`}>
            <span>Medidas descartadas</span>
            <strong data-descartes={drops}>{drops}</strong>
          </p>
          <p className={`emb__tile ${res.misses.length ? 'emb__tile--danger' : 'emb__tile--ok'}`}>
            <span>Prazos perdidos</span>
            <strong>{res.misses.length}</strong>
          </p>
        </div>
        <p className="lw__note">
          Durante os 45 ms do apagamento, chegam 4 ou 5 medidas. A fila precisa guardar todas, ou
          alguém precisa decidir o que acontece com as que não cabem.
        </p>
      </div>
    </section>
  );
}
