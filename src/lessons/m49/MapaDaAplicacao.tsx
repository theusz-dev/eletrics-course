/*
 * Lesson 49.1: the files of a Zephyr application. Click a file to see what
 * it holds and which build step reads it; then answer where each change goes.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import { ARQUIVOS, ETAPAS, TAREFAS, conferir } from './aplicacao';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m49.css';

export default function MapaDaAplicacao() {
  const titleId = useId();
  const [sel, setSel] = useState('main');
  const [tarefa, setTarefa] = useState(0);
  const [resposta, setResposta] = useState<Record<number, string>>({});

  const arq = ARQUIVOS.find((a) => a.id === sel)!;
  const etapa = ETAPAS.find((e) => e.id === arq.etapa)!;
  const escolhida = resposta[tarefa];
  const acertou = escolhida !== undefined && conferir(tarefa, escolhida);
  const acertos = TAREFAS.filter((_, i) => resposta[i] && conferir(i, resposta[i]!)).length;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Aplicação Zephyr</p>
        <h3 className="lw__title" id={titleId}>
          Mapa de uma aplicação Zephyr
        </h3>
        <p className="lw__lead">
          Quatro arquivos são seus; os outros o west build gera. Clique em cada um para ver o que
          tem dentro e quem lê.
        </p>
      </div>
      <div className="lw__body">
        <ul className="z49__tree" aria-label="Arquivos da aplicação">
          {ARQUIVOS.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                className="lw__btn z49__file"
                aria-pressed={sel === a.id}
                onClick={() => setSel(a.id)}
                data-arquivo={a.id}
              >
                <span className="emb__mono">
                  <span className="z49__pasta">{a.caminho.replace(/[^/]+$/, '')}</span>
                  <span className="z49__arq">{a.caminho.split('/').pop()}</span>
                </span>
                <small>{a.seu ? 'você escreve' : 'gerado'}</small>
              </button>
            </li>
          ))}
        </ul>
        <p className="lw__note" data-papel>
          <strong>{arq.caminho}:</strong> {arq.papel}
        </p>
        <CodeListing code={arq.conteudo} label={`Conteúdo de ${arq.caminho}`} />
        <ol className="z49__steps" aria-label="Etapas do west build">
          {ETAPAS.map((e) => (
            <li key={e.id} className={e.id === etapa.id ? 'z49__step--on' : undefined}>
              <strong>{e.nome}</strong>
              <span>{e.detalhe}</span>
            </li>
          ))}
        </ol>
        <fieldset className="lw__group">
          <legend className="lw__legend">
            Onde você mexe? ({acertos} de {TAREFAS.length})
          </legend>
          <label className="lw__field">
            <span className="lw__legend">Situação</span>
            <select value={tarefa} onChange={(e) => setTarefa(Number(e.target.value))}>
              {TAREFAS.map((t, i) => (
                <option key={i} value={i}>
                  {i + 1}. {t.pergunta}
                </option>
              ))}
            </select>
          </label>
          <div className="lw__choices">
            {ARQUIVOS.map((a) => (
              <label key={a.id} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-t${tarefa}`}
                  checked={escolhida === a.id}
                  onChange={() => setResposta((r) => ({ ...r, [tarefa]: a.id }))}
                />
                {a.caminho}
              </label>
            ))}
          </div>
          {escolhida !== undefined && (
            <p
              className={`lw__status ${acertou ? 'lw__status--ok' : 'lw__status--danger'}`}
              aria-live="polite"
              data-resposta={acertou ? 'certo' : 'errado'}
            >
              <span className="lw__status-dot" aria-hidden="true" />
              {acertou
                ? TAREFAS[tarefa]!.explicacao
                : 'Ainda não. Leia o papel de cada arquivo acima.'}
            </p>
          )}
        </fieldset>
      </div>
    </section>
  );
}
