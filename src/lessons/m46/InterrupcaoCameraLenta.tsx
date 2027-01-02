/*
 * Lesson 46.5: an interrupt in slow motion, at register level: the stacked
 * frame, EXC_RETURN and the cycle cost, in five scenarios.
 */
import { useId, useState } from 'react';
import { SCENARIOS, exception, hex, type ExcScenario } from './excecao';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m46.css';

export default function InterrupcaoCameraLenta() {
  const titleId = useId();
  const [sc, setSc] = useState<ExcScenario>('simples');
  const r = exception(sc);
  const info = SCENARIOS.find((s) => s.id === sc)!;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Exceções</p>
        <h3 className="lw__title" id={titleId}>
          Uma interrupção em câmera lenta
        </h3>
        <p className="lw__lead">
          Tudo o que o processador faz sozinho, no hardware, entre o pedido da interrupção e a
          primeira linha do seu tratador, e na volta.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tabs" role="group" aria-label="Cenário">
          {SCENARIOS.map((s) => (
            <button
              key={s.id}
              type="button"
              className="lw__btn"
              aria-pressed={sc === s.id}
              onClick={() => setSc(s.id)}
            >
              {s.name}
            </button>
          ))}
        </div>
        <p className="m46__muted">{info.story}</p>
        <ol className="m46__events">
          {r.events.map((e, i) => (
            <li key={i} data-kind={e.kind}>
              <strong>ciclo {e.cycle}</strong>
              <span>{e.text}</span>
            </li>
          ))}
        </ol>
        <div className="emb__scroll" tabIndex={0} role="region" aria-label="O quadro empilhado">
          <table className="emb__table">
            <thead>
              <tr>
                <th scope="col">Endereço ({r.stack})</th>
                <th scope="col">Registrador</th>
                <th scope="col">Valor salvo</th>
              </tr>
            </thead>
            <tbody>
              {r.frame.map((f) => (
                <tr key={f.name}>
                  <td className="emb__mono">{hex(f.addr)}</td>
                  <th scope="row" className="emb__mono">
                    {f.name}
                  </th>
                  <td className="emb__mono">{hex(f.value)}</td>
                </tr>
              ))}
              {r.frameWords > 8 && (
                <tr>
                  <td className="emb__mono">{hex(r.spAfter + 32)}…</td>
                  <th scope="row" className="emb__mono">
                    s0 a s15, FPSCR
                  </th>
                  <td>espaço reservado; copiados só se o tratador usar a FPU</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>EXC_RETURN no lr</span>
            <strong className="emb__mono" data-exc-return={hex(r.excReturn)}>
              {hex(r.excReturn)}
            </strong>
          </p>
          <p className="emb__tile">
            <span>Pilha usada para empilhar</span>
            <strong data-pilha={r.stack}>{r.stack}</strong>
          </p>
          <p className="emb__tile">
            <span>Palavras empilhadas</span>
            <strong>{r.frameWords}</strong>
          </p>
          <p className="emb__tile">
            <span>Ciclos de entrada e saída, fora os tratadores</span>
            <strong data-custo={r.totalOverhead}>{r.totalOverhead}</strong>
          </p>
        </div>
      </div>
    </section>
  );
}
