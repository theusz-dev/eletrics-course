/*
 * Lesson 40.8: USB enumeration of a virtual serial port, step by step.
 */
import { useId, useState } from 'react';
import { ENUMERATION } from './usb';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m40.css';

const WHO = { host: 'Computador', dispositivo: 'Placa', fio: 'Cabo' } as const;

export default function EnumeracaoUsb() {
  const titleId = useId();
  const [n, setN] = useState(1);
  const cur = ENUMERATION[n - 1]!;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">USB</p>
        <h3 className="lw__title" id={titleId}>
          A placa vira uma porta serial no computador
        </h3>
        <p className="lw__lead">
          O que acontece entre ligar o cabo e a porta COM aparecer, passo a passo.
        </p>
      </div>
      <div className="lw__body">
        <ol className="m40__card" aria-label="Passos da enumeração">
          {ENUMERATION.slice(0, n).map((s, i) => (
            <li key={i} aria-current={i === n - 1 ? 'step' : undefined}>
              <strong>{WHO[s.who]}:</strong> {s.title}
            </li>
          ))}
        </ol>
        <p className="lw__status lw__status--ok" aria-live="polite" data-passo={n}>
          <span className="lw__status-dot" aria-hidden="true" />
          <span>
            <strong>{cur.title}.</strong> {cur.detail}
          </span>
        </p>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Endereço do dispositivo</span>
            <strong data-endereco={cur.address}>{cur.address}</strong>
          </p>
          <p className="emb__tile">
            <span>Passo</span>
            <strong>
              {n} de {ENUMERATION.length}
            </strong>
          </p>
        </div>
        <div className="m40__row">
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            disabled={n >= ENUMERATION.length}
            onClick={() => setN((k) => k + 1)}
          >
            Próximo passo
          </button>
          <button type="button" className="lw__btn" disabled={n === 1} onClick={() => setN(1)}>
            Recomeçar
          </button>
        </div>
      </div>
    </section>
  );
}
