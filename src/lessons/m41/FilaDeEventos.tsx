/*
 * Lesson 41.4: an event loop with publish and subscribe, and what one slow
 * handler does to everybody else.
 */
import { useId, useState } from 'react';
import { BUTTON_LIMIT_MS, handlers, runLoop } from './eventos';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m41.css';

export default function FilaDeEventos() {
  const titleId = useId();
  const [slow, setSlow] = useState(false);
  const r = runLoop(slow);
  const hs = handlers(slow);
  const ok = r.worstButtonLatency <= BUTTON_LIMIT_MS;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Eventos</p>
        <h3 className="lw__title" id={titleId}>
          Um laço de eventos e quem assina o quê
        </h3>
        <p className="lw__lead">
          Um timer e um botão publicam eventos; os módulos que assinam cada evento rodam até o fim,
          um de cada vez. O botão precisa responder em até {BUTTON_LIMIT_MS} ms.
        </p>
      </div>
      <div className="lw__body">
        <label className="lw__check">
          <input type="checkbox" checked={slow} onChange={(e) => setSlow(e.target.checked)} />O
          display redesenha a tela inteira dentro do próprio tratador
        </label>
        <div
          className="emb__scroll"
          tabIndex={0}
          role="region"
          aria-label="Quem assina cada evento"
        >
          <table className="emb__table">
            <thead>
              <tr>
                <th scope="col">Evento</th>
                <th scope="col">Módulo</th>
                <th scope="col">O que faz</th>
              </tr>
            </thead>
            <tbody>
              {hs.map((h, i) => (
                <tr key={i}>
                  <td className="emb__mono">{h.topic}</td>
                  <td>{h.module}</td>
                  <td>{h.label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="emb__tiles">
          <p className={`emb__tile ${ok ? 'emb__tile--ok' : 'emb__tile--danger'}`}>
            <span>Pior espera de um aperto do botão</span>
            <strong data-espera={r.worstButtonLatency}>{r.worstButtonLatency} ms</strong>
          </p>
          <p className="emb__tile">
            <span>Maior fila</span>
            <strong data-fila={r.maxQueue}>{r.maxQueue} eventos</strong>
          </p>
        </div>
        <div className="emb__scroll" tabIndex={0} role="region" aria-label="Linha do tempo do laço">
          <table className="emb__table">
            <thead>
              <tr>
                <th scope="col">Evento</th>
                <th scope="col">De</th>
                <th scope="col">Publicado</th>
                <th scope="col">Começou</th>
                <th scope="col">Esperou</th>
              </tr>
            </thead>
            <tbody>
              {r.processed.map((p, i) => (
                <tr key={i}>
                  <td className="emb__mono">{p.topic}</td>
                  <td>{p.origin}</td>
                  <td className="emb__num">{p.posted} ms</td>
                  <td className="emb__num">{p.start} ms</td>
                  <td className="emb__num">{p.latency} ms</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p
          className={`lw__status ${ok ? 'lw__status--ok' : 'lw__status--danger'}`}
          aria-live="polite"
        >
          <span className="lw__status-dot" aria-hidden="true" />
          <span>
            {ok
              ? 'Todo tratador é curto: cada evento começa poucos milissegundos depois de publicado.'
              : 'Um tratador de 45 ms segura a fila inteira: o botão espera, e até o tique de 100 ms atrasa.'}
          </span>
        </p>
      </div>
    </section>
  );
}
