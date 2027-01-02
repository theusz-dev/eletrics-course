/*
 * Lesson 41.5: the thermostat runs against three sensor implementations
 * without changing a line of its own code.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import { APP_CODE, IMPLS, run, type Impl } from './interfaces';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m41.css';

export default function TrocarOSensor() {
  const titleId = useId();
  const selId = useId();
  const [impl, setImpl] = useState<Impl>('real');
  const info = IMPLS.find((i) => i.id === impl)!;
  const ticks = run(impl);
  const main = `/* main.c: a única linha que muda */\n${info.line}\ntermostato_t t = { .sensor = s, .alvo = 2000 };\nfor (;;) { termostato_passo(&t); espera_ms(1000); }`;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Interfaces em C</p>
        <h3 className="lw__title" id={titleId}>
          Trocar o sensor sem tocar no termostato
        </h3>
        <p className="lw__lead">
          O termostato recebe um <code>sensor_t *</code>. Troque a implementação e veja o que muda e
          o que fica igual.
        </p>
      </div>
      <div className="lw__body">
        <label className="lw__field" htmlFor={selId}>
          <span className="lw__legend">Implementação do sensor</span>
          <select id={selId} value={impl} onChange={(e) => setImpl(e.target.value as Impl)}>
            {IMPLS.map((i) => (
              <option key={i.id} value={i.id}>
                {i.label}
              </option>
            ))}
          </select>
        </label>
        <p className="lw__note">{info.where}</p>
        <CodeListing code={main} label="main.c" on={[2]} />
        <CodeListing code={APP_CODE} label="termostato.c, sem mudanças" />
        <div className="emb__tiles">
          <p className="emb__tile emb__tile--ok">
            <span>Linhas mudadas em termostato.c</span>
            <strong data-mudadas="0">0</strong>
          </p>
        </div>
        <div
          className="emb__scroll"
          tabIndex={0}
          role="region"
          aria-label="Seis passos do termostato"
        >
          <table className="emb__table" data-impl={impl}>
            <thead>
              <tr>
                <th scope="col">Passo</th>
                <th scope="col">Leitura</th>
                <th scope="col">Falhas seguidas</th>
                <th scope="col">Aquecedor</th>
              </tr>
            </thead>
            <tbody>
              {ticks.map((t, i) => (
                <tr key={i} data-passo={i + 1} data-aquecedor={t.heater ? 'ligado' : 'desligado'}>
                  <td className="emb__num">{i + 1}</td>
                  <td className="emb__mono">{t.reading}</td>
                  <td className="emb__num">{t.failures}</td>
                  <td>{t.heater ? 'ligado' : 'desligado'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
