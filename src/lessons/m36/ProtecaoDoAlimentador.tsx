/*
 * Lesson 36.7: a fault on a 13,8 kV feeder. The relay sees it, the breaker
 * opens and, if the reclose is on, tries again a second later.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { protection, restored, type FaultKind } from './subestacao';
import '../m00/widget.css';
import './m36.css';

const FAULTS: { id: FaultKind; label: string }[] = [
  { id: 'transitoria', label: 'Um galho encosta nos fios e cai' },
  { id: 'permanente', label: 'Uma árvore cai e fica sobre os fios' },
];

export default function ProtecaoDoAlimentador() {
  const titleId = useId();
  const [kind, setKind] = useState<FaultKind>('transitoria');
  const [reclose, setReclose] = useState(true);
  const [ran, setRan] = useState(false);
  const events = protection(kind, reclose);
  const ok = restored(kind, reclose);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Proteção</p>
        <h3 className="lw__title" id={titleId}>
          O curto no alimentador do bairro
        </h3>
        <p className="lw__lead">
          Escolha o que acontece na rede e se o religamento automático está ligado. Depois provoque
          a falta.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">O que acontece na rede</legend>
          <div className="lw__choices lw__choices--stack">
            {FAULTS.map((f) => (
              <label key={f.id} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-falta`}
                  checked={kind === f.id}
                  onChange={() => {
                    setKind(f.id);
                    setRan(false);
                  }}
                />
                {f.label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="lw__controls">
          <label className="lw__check">
            <input
              type="checkbox"
              checked={reclose}
              onChange={(e) => {
                setReclose(e.target.checked);
                setRan(false);
              }}
            />
            Religamento automático ligado
          </label>
          <button type="button" className="lw__btn lw__btn--primary" onClick={() => setRan(true)}>
            Provocar a falta
          </button>
        </div>
        {ran && (
          <ol className="m36__passos" aria-live="polite">
            {events.map((e, k) => (
              <li key={k}>
                <span>{e.text}</span>
                <span>{formatNumber(e.t * 1000, 0)} ms</span>
              </li>
            ))}
          </ol>
        )}
        <div role="status" data-religamento={ran ? (ok ? 'voltou' : 'apagado') : 'parado'}>
          {ran && (
            <p className={`lw__status ${ok ? 'lw__status--ok' : 'lw__status--danger'}`}>
              {ok
                ? 'A energia voltou em pouco mais de 1 segundo: o bairro viu só uma piscada.'
                : 'O bairro ficou sem energia até a equipe chegar. '}
              {!ok &&
                (kind === 'transitoria'
                  ? 'O galho já tinha caído: com o religamento, teria sido só uma piscada.'
                  : 'Religar não adianta enquanto a árvore estiver lá, e por isso o disjuntor bloqueia.')}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
