/*
 * Lesson 52.2: the undocumented board in 3D. Pick a part, read
 * its marking, package and the traces around it, and say what it is. With
 * every part identified, the block diagram appears.
 */
import { useId, useState } from 'react';
import Palco from '../embarcados/Palco';
import { BLOCOS, FUNCOES, PECAS, acertos, type Funcao } from './placa';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m52.css';

export default function MapaDaPlaca({ poster }: { poster?: string }) {
  const titleId = useId();
  const [sel, setSel] = useState('U1');
  const [resp, setResp] = useState<Record<string, Funcao | undefined>>({});
  const p = PECAS.find((x) => x.ref === sel)!;
  const r = resp[sel];
  const ok = acertos(resp);
  const done = ok === PECAS.length;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Placa sem documentação</p>
        <h3 className="lw__title" id={titleId}>
          Mapeie a placa
        </h3>
        <p className="lw__lead">
          Escolha uma peça para ler a marcação com a lupa e ver as trilhas em volta. Diga o que ela
          é. Com todas identificadas, o diagrama de blocos aparece.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="undocumented-board"
          props={{ focus: sel, labels: false }}
          label="Placa sem documentação em 3D"
          description={`Placa de controle vista de cima, com a peça ${sel} circulada.`}
          poster={poster}
          height={420}
          caption={`${sel} está circulada. Gire e aproxime para seguir as trilhas que saem dela.`}
        />
        <div className="re__refs" role="group" aria-label="Peças da placa">
          {PECAS.map((q) => (
            <button
              key={q.ref}
              type="button"
              className="re__ref"
              aria-pressed={q.ref === sel}
              data-peca={q.ref}
              data-ok={resp[q.ref] === q.funcao}
              onClick={() => setSel(q.ref)}
            >
              {q.ref}
              {resp[q.ref] === q.funcao && <span aria-label="identificada">✓</span>}
            </button>
          ))}
        </div>

        <div className="re__card" aria-live="polite">
          <h4>
            {p.ref}: {p.encapsulamento}
          </h4>
          <p>
            <strong>Marcação:</strong>{' '}
            <span className="emb__mono" data-marcacao>
              {p.marcacao}
            </span>
          </p>
          <p>
            <strong>Trilhas:</strong> {p.pistas}
          </p>
        </div>

        <fieldset className="lw__group">
          <legend className="lw__legend">O que é {p.ref}?</legend>
          <div className="lw__choices">
            {FUNCOES.map((f) => (
              <label key={f.id} className="lw__choice">
                <input
                  type="radio"
                  name={`funcao-${p.ref}`}
                  checked={r === f.id}
                  onChange={() => setResp((x) => ({ ...x, [p.ref]: f.id }))}
                />
                {f.texto}
              </label>
            ))}
          </div>
        </fieldset>
        {r && (
          <p
            className={`lw__status ${r === p.funcao ? 'lw__status--ok' : 'lw__status--danger'}`}
            data-identificacao={r === p.funcao ? 'certo' : 'errado'}
          >
            <span className="lw__status-dot" aria-hidden="true" />
            {r === p.funcao
              ? p.descoberta
              : 'Ainda não. Releia a marcação e veja para onde vão as trilhas.'}
          </p>
        )}

        <p className="lw__note" data-identificadas>
          Peças identificadas: {ok} de {PECAS.length}
        </p>
        {done && (
          <div className="re__card" data-diagrama>
            <h4>Diagrama de blocos</h4>
            <ul className="re__blocks">
              {BLOCOS.map((b) => (
                <li key={`${b.de}-${b.para}`}>
                  {b.de} → {b.para}: {b.como}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
