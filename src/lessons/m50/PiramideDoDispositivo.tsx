/*
 * Lesson 50.1: pick a device and see which levels of the automation pyramid
 * it touches, which networks it speaks, how fast, and what its firmware has
 * to guarantee.
 */
import { useId, useState } from 'react';
import { DISPOSITIVOS, NIVEIS } from './piramide';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m50.css';

export default function PiramideDoDispositivo() {
  const titleId = useId();
  const [id, setId] = useState(DISPOSITIVOS[0]!.id);
  const d = DISPOSITIVOS.find((x) => x.id === id)!;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Pirâmide da automação</p>
        <h3 className="lw__title" id={titleId}>
          Onde o seu firmware mora
        </h3>
        <p className="lw__lead">
          Escolha um aparelho e veja em que níveis da fábrica ele trabalha, que redes fala e o que o
          cliente espera do firmware dele.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tabs" role="group" aria-label="Aparelho">
          {DISPOSITIVOS.map((x) => (
            <button
              key={x.id}
              type="button"
              className="lw__btn"
              aria-pressed={x.id === id}
              onClick={() => setId(x.id)}
            >
              {x.nome}
            </button>
          ))}
        </div>
        <div
          className="m50__piramide"
          role="list"
          aria-label="Níveis da pirâmide"
          data-niveis={d.niveis.join(',')}
        >
          {NIVEIS.map((n, i) => {
            const on = d.niveis.includes(n.id);
            return (
              <div
                key={n.id}
                role="listitem"
                className={`m50__nivel ${on ? 'm50__nivel--on' : ''}`}
                style={{ width: `${44 + i * 14}%` }}
                aria-label={`${n.nome}${on ? ': o aparelho trabalha aqui' : ''}`}
              >
                <span>
                  {n.nome}
                  {on ? ' ●' : ''}
                </span>
                <small>{n.exemplo}</small>
              </div>
            );
          })}
        </div>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Redes que costuma falar</span>
            <strong style={{ fontFamily: 'inherit', fontSize: '0.95rem' }}>
              {d.redes.join(' · ')}
            </strong>
          </p>
          <p className="emb__tile">
            <span>Ciclo típico da rede</span>
            <strong data-ciclo>{d.ciclo}</strong>
          </p>
        </div>
        <div className="lw__controls lw__controls--cols">
          <div className="lw__note">
            <strong>O que o firmware faz</strong>
            <ul>
              {d.firmware.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </div>
          <div className="lw__note">
            <strong>O que o cliente industrial cobra</strong>
            <ul>
              {d.exige.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
