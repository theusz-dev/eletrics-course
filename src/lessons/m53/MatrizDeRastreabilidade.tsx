/*
 * Lesson 53.5: a traceability matrix with gaps. For each row, say what is
 * missing, then check.
 */
import { useId, useState } from 'react';
import { conferirMatriz, DIAGNOSTICOS, MATRIZ, type Diagnostico } from './rastreabilidade';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m53.css';

const vazio = (s: string) => s || '—';

export default function MatrizDeRastreabilidade() {
  const titleId = useId();
  const [resp, setResp] = useState<Record<string, Diagnostico>>({});
  const [conferido, setConferido] = useState(false);
  const acertos = conferirMatriz(resp);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Rastreabilidade</p>
        <h3 className="lw__title" id={titleId}>
          A matriz do aquecedor tem lacunas
        </h3>
        <p className="lw__lead">
          Cada linha liga um requisito ao projeto, ao código e ao teste. Diga o que falta em cada
          uma, como faria um auditor.
        </p>
      </div>
      <div className="lw__body">
        <div
          className="emb__scroll m53__tabela"
          tabIndex={0}
          role="region"
          aria-label="Matriz de rastreabilidade"
        >
          <table className="emb__table">
            <thead>
              <tr>
                <th scope="col">Requisito</th>
                <th scope="col">Projeto</th>
                <th scope="col">Código</th>
                <th scope="col">Teste</th>
                <th scope="col">Diagnóstico</th>
              </tr>
            </thead>
            <tbody>
              {MATRIZ.map((l) => (
                <tr
                  key={l.id}
                  data-linha={l.id}
                  data-certo={conferido ? (resp[l.id] === l.certo ? 'sim' : 'nao') : undefined}
                >
                  <td>
                    <strong>{l.id}</strong> {l.requisito}
                  </td>
                  <td>{vazio(l.projeto)}</td>
                  <td>
                    <code>{vazio(l.codigo)}</code>
                  </td>
                  <td>{vazio(l.teste)}</td>
                  <td>
                    <select
                      aria-label={`Diagnóstico de ${l.id}`}
                      value={resp[l.id] ?? ''}
                      onChange={(e) => {
                        setConferido(false);
                        setResp((r) => ({ ...r, [l.id]: e.target.value as Diagnostico }));
                      }}
                    >
                      <option value="" disabled>
                        Escolha
                      </option>
                      {DIAGNOSTICOS.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.texto}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button
          type="button"
          className="lw__btn lw__btn--primary"
          onClick={() => setConferido(true)}
        >
          Conferir
        </button>
        {conferido && (
          <div className="emb__reg" aria-live="polite">
            <p
              className={`lw__status ${acertos === MATRIZ.length ? 'lw__status--ok' : 'lw__status--warn'}`}
              data-acertos={acertos}
            >
              <span className="lw__status-dot" aria-hidden="true" />
              {acertos} de {MATRIZ.length} diagnósticos certos.
            </p>
            <ul className="emb__reg">
              {MATRIZ.map((l) => (
                <li key={l.id} className="lw__note">
                  <strong>
                    {l.id}: {DIAGNOSTICOS.find((d) => d.id === l.certo)!.texto}.
                  </strong>{' '}
                  {l.explicacao}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
