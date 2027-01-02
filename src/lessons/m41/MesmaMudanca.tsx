/*
 * Lesson 41.1: the same change request in a single-file firmware and in a
 * layered one.
 */
import { useId, useState } from 'react';
import { CHANGES, FIRMWARE_FILES, summary, type Firmware } from './mudanca';
import { formatNumber } from '../m00/formato';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m41.css';

const NAMES: Record<Firmware, string> = {
  espaguete: 'Firmware A: um main.c',
  camadas: 'Firmware B: em camadas',
};

export default function MesmaMudanca() {
  const titleId = useId();
  const [k, setK] = useState(0);
  const c = CHANGES[k]!;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Arquitetura</p>
        <h3 className="lw__title" id={titleId}>
          O mesmo pedido em dois firmwares
        </h3>
        <p className="lw__lead">
          Os dois firmwares fazem exatamente a mesma coisa hoje. Escolha um pedido do cliente e veja
          quanto cada um precisa mudar.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tabs" role="group" aria-label="Pedido de mudança">
          {CHANGES.map((x, i) => (
            <button
              key={x.id}
              type="button"
              className="lw__btn"
              aria-pressed={k === i}
              onClick={() => setK(i)}
            >
              {x.label}
            </button>
          ))}
        </div>
        <p className="lw__note">{c.ask}</p>
        <div className="m41__cols">
          {(['espaguete', 'camadas'] as const).map((f) => {
            const s = summary(f, c);
            const i = c.impact[f];
            return (
              <div key={f} className="m41__card" data-firmware={f}>
                <h4>{NAMES[f]}</h4>
                <p className="m41__muted">{FIRMWARE_FILES[f].join(', ')}</p>
                <div className="emb__tiles">
                  <p className="emb__tile">
                    <span>Lugares tocados</span>
                    <strong data-lugares={s.places}>{s.places}</strong>
                  </p>
                  <p className="emb__tile">
                    <span>Linhas mudadas</span>
                    <strong>{formatNumber(s.lines, 0)}</strong>
                  </p>
                  <p className={`emb__tile ${s.testable ? 'emb__tile--ok' : 'emb__tile--warn'}`}>
                    <span>Dá para testar sem a placa?</span>
                    <strong data-testavel={s.testable ? 'sim' : 'nao'}>
                      {s.testable ? 'Sim' : 'Não'}
                    </strong>
                  </p>
                </div>
                <ul>
                  {i.places.map((p, j) => (
                    <li key={j}>
                      <code>{p.file}</code>: {p.what}
                    </li>
                  ))}
                </ul>
                <p className="m41__muted">
                  <strong>Risco:</strong> {i.risk}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
