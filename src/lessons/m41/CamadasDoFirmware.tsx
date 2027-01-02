/*
 * Lesson 41.2: classify firmware pieces into layers, then judge calls.
 */
import { useId, useState } from 'react';
import { CALLS, LAYERS, PIECES, score, type Layer } from './camadas';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m41.css';

export default function CamadasDoFirmware() {
  const titleId = useId();
  const base = useId();
  const [ans, setAns] = useState<Record<string, Layer | undefined>>({});
  const [calls, setCalls] = useState<Record<string, boolean | undefined>>({});
  const right = score(ans);
  const callsRight = CALLS.filter((c) => calls[c.id] === c.ok).length;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Camadas</p>
        <h3 className="lw__title" id={titleId}>
          Cada arquivo na sua camada
        </h3>
        <p className="lw__lead">
          Primeiro, diga em que camada fica cada arquivo. Depois, julgue cinco chamadas entre eles.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__scroll" tabIndex={0} role="region" aria-label="Camadas">
          <table className="emb__table">
            <thead>
              <tr>
                <th scope="col">Camada</th>
                <th scope="col">Regra</th>
                <th scope="col">Arquivos que você já acertou</th>
              </tr>
            </thead>
            <tbody>
              {LAYERS.map((l) => (
                <tr key={l.id}>
                  <th scope="row">{l.label}</th>
                  <td>{l.rule}</td>
                  <td>
                    <span className="m41__chips">
                      {PIECES.filter((x) => x.layer === l.id && ans[x.id] === l.id).map((x) => (
                        <code key={x.id}>{x.name}</code>
                      ))}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="m41__cols">
          {PIECES.map((p) => {
            const a = ans[p.id];
            const id = `${base}-${p.id}`;
            return (
              <div key={p.id} className="m41__card" data-peca={p.id}>
                <h4>
                  <code>{p.name}</code>
                </h4>
                <p className="m41__muted">{p.does}</p>
                <label className="lw__field" htmlFor={id}>
                  <span className="lw__legend">Camada de {p.name}</span>
                  <select
                    id={id}
                    value={a ?? ''}
                    onChange={(e) => setAns((x) => ({ ...x, [p.id]: e.target.value as Layer }))}
                  >
                    <option value="">Escolha…</option>
                    {LAYERS.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </label>
                {a && (
                  <p
                    className={`lw__status ${a === p.layer ? 'lw__status--ok' : 'lw__status--warn'}`}
                    data-certo={a === p.layer ? 'sim' : 'nao'}
                  >
                    <span className="lw__status-dot" aria-hidden="true" />
                    <span>
                      {a === p.layer
                        ? `Certo. ${p.why}`
                        : 'Ainda não. Releia a regra de cada camada.'}
                    </span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
        <p className="lw__note" data-acertos={right}>
          {right} de {PIECES.length} arquivos na camada certa.
        </p>
        <h4>As chamadas</h4>
        <div className="m41__cols">
          {CALLS.map((c) => {
            const v = calls[c.id];
            return (
              <div key={c.id} className="m41__card" data-chamada={c.id}>
                <p>
                  <code>{c.from}</code> chama <code>{c.what}</code>
                </p>
                <div className="emb__tabs" role="group" aria-label={`Julgar a chamada ${c.what}`}>
                  <button
                    type="button"
                    className="lw__btn"
                    aria-pressed={v === true}
                    onClick={() => setCalls((x) => ({ ...x, [c.id]: true }))}
                  >
                    Pode
                  </button>
                  <button
                    type="button"
                    className="lw__btn"
                    aria-pressed={v === false}
                    onClick={() => setCalls((x) => ({ ...x, [c.id]: false }))}
                  >
                    Viola as camadas
                  </button>
                </div>
                {v !== undefined && (
                  <p
                    className={`lw__status ${v === c.ok ? 'lw__status--ok' : 'lw__status--warn'}`}
                    data-certo={v === c.ok ? 'sim' : 'nao'}
                  >
                    <span className="lw__status-dot" aria-hidden="true" />
                    <span>{v === c.ok ? c.why : 'Pense em quem depende de quem.'}</span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
        <p className="lw__note">
          {callsRight} de {CALLS.length} chamadas julgadas certo.
        </p>
      </div>
    </section>
  );
}
