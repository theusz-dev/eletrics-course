/*
 * Lesson 42.8: three broken firmwares (deadlock, starvation, race) and their
 * fixes, read from the timeline.
 */
import { useId, useState } from 'react';
import { simulate } from './rtos';
import { brokenSystem, type Broken } from './cenarios';
import Gantt, { GanttLegend } from './Gantt';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m42.css';

const CASES: readonly { id: Broken; label: string; story: string; fix: string }[] = [
  {
    id: 'deadlock',
    label: 'Firmware 1: parou de registrar',
    story:
      'Depois de alguns milissegundos, o registro e a configuração param para sempre. Só a tela continua.',
    fix: 'As duas tarefas pegam os mutex na mesma ordem: primeiro o I2C, depois a flash',
  },
  {
    id: 'fome',
    label: 'Firmware 2: o watchdog reinicia',
    story:
      'O equipamento reinicia a cada poucos segundos, pelo watchdog. O controle também parece não rodar.',
    fix: 'A tarefa de rede bloqueia esperando pacote numa fila, com tempo limite, em vez de conferir sem parar',
  },
  {
    id: 'corrida',
    label: 'Firmware 3: o contador erra',
    story:
      'Duas tarefas somam pulsos num contador compartilhado. No fim do teste, o total sai menor que os pulsos.',
    fix: 'A leitura, a soma e a escrita do contador ficam dentro de um mutex',
  },
];

export default function TresTravados() {
  const titleId = useId();
  const [k, setK] = useState(0);
  const [fixed, setFixed] = useState(false);
  const c = CASES[k]!;
  const sys = brokenSystem(c.id, fixed);
  const res = simulate(sys);
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Depuração</p>
        <h3 className="lw__title" id={titleId}>
          Três firmwares com defeito
        </h3>
        <p className="lw__lead">Leia a linha do tempo, ache a causa e aplique a correção.</p>
      </div>
      <div className="lw__body">
        <div className="emb__tabs" role="group" aria-label="Firmware">
          {CASES.map((x, i) => (
            <button
              key={x.id}
              type="button"
              className="lw__btn"
              aria-pressed={k === i}
              onClick={() => {
                setK(i);
                setFixed(false);
              }}
            >
              {x.label}
            </button>
          ))}
        </div>
        <p className="lw__note">{c.story}</p>
        <Gantt res={res} tasks={sys.tasks} label={`Linha do tempo do ${c.label}`} />
        <GanttLegend />
        <label className="lw__check">
          <input type="checkbox" checked={fixed} onChange={(e) => setFixed(e.target.checked)} />
          Correção: {c.fix}
        </label>
        <div className="emb__tiles" data-caso={c.id}>
          {c.id === 'deadlock' && (
            <p className={`emb__tile ${res.stuck.length ? 'emb__tile--danger' : 'emb__tile--ok'}`}>
              <span>Tarefas travadas para sempre</span>
              <strong data-travadas={res.stuck.length}>{res.stuck.length}</strong>
            </p>
          )}
          {c.id === 'fome' && (
            <p
              className={`emb__tile ${res.responses.watchdog!.length ? 'emb__tile--ok' : 'emb__tile--danger'}`}
            >
              <span>Vezes que o watchdog foi alimentado</span>
              <strong data-watchdog={res.responses.watchdog!.length}>
                {res.responses.watchdog!.length}
              </strong>
            </p>
          )}
          {c.id === 'corrida' && (
            <p
              className={`emb__tile ${res.vars.contador === res.writes.contador ? 'emb__tile--ok' : 'emb__tile--danger'}`}
            >
              <span>Contador / pulsos somados</span>
              <strong data-contador={res.vars.contador}>
                {res.vars.contador} / {res.writes.contador}
              </strong>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
