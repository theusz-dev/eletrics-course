/*
 * Lesson 44.1: four chores of a firmware developer and the Python script that
 * does each one. Pick a chore, read how it is done by hand, run the script.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import LogView from './LogView';
import { TAREFAS } from './tarefas';
import '../m00/widget.css';
import '../embarcados/embarcados.css';

export default function TarefasDoDia() {
  const titleId = useId();
  const [k, setK] = useState(0);
  const [rodou, setRodou] = useState<Record<number, boolean>>({});
  const t = TAREFAS[k]!;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Python no dia a dia</p>
        <h3 className="lw__title" id={titleId}>
          Quatro tarefas, quatro scripts
        </h3>
        <p className="lw__lead">
          Escolha uma tarefa, veja como ela é feita à mão e rode o script que faz o mesmo em menos
          de um segundo.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tabs" role="group" aria-label="Tarefa">
          {TAREFAS.map((x, i) => (
            <button
              key={x.id}
              type="button"
              className="lw__btn"
              aria-pressed={i === k}
              onClick={() => setK(i)}
            >
              {x.titulo}
            </button>
          ))}
        </div>
        <p className="lw__note">
          <strong>À mão:</strong> {t.aMao}
        </p>
        <CodeListing code={t.script} label={`Script em Python: ${t.titulo}`} />
        <button
          type="button"
          className="lw__btn lw__btn--primary"
          onClick={() => setRodou((r) => ({ ...r, [k]: true }))}
        >
          Rodar o script
        </button>
        {rodou[k] ? (
          <LogView
            label="Saída do script"
            lines={[
              { kind: 'in', text: `$ python ${t.id}.py` },
              ...t.saida().map((text) => ({ kind: 'out' as const, text })),
            ]}
          />
        ) : null}
        <p className="lw__note" data-rodados>
          Scripts rodados: {Object.keys(rodou).length} de {TAREFAS.length}
        </p>
      </div>
    </section>
  );
}
