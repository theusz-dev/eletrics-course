/*
 * Lesson 49.9: one week of the LoRaWAN field station. Turn on faults, pick
 * the firmware strategies and check the "done" criteria of the workshop.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { ESTRATEGIAS, FALHAS, simularSemana, type EstrategiaId, type FalhaId } from './estacao';
import '../m00/widget.css';
import '../embarcados/embarcados.css';

function alterna<T>(lista: T[], x: T, on: boolean): T[] {
  return on ? [...lista, x] : lista.filter((y) => y !== x);
}

export default function EstacaoComFalhas() {
  const titleId = useId();
  const [falhas, setFalhas] = useState<FalhaId[]>(FALHAS.map((f) => f.id));
  const [est, setEst] = useState<EstrategiaId[]>([]);
  const s = simularSemana(falhas, est);
  const pctEntregue = (100 * s.entregues) / s.total;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Oficina</p>
        <h3 className="lw__title" id={titleId}>
          Uma semana da estação de campo
        </h3>
        <p className="lw__lead">
          A estação mede a umidade do solo e a chuva a cada 15 minutos e manda por LoRaWAN. Ligue as
          falhas, escolha o que o firmware faz e veja se ela cumpre os critérios de pronto.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">O que acontece na semana</legend>
          {FALHAS.map((f) => (
            <label key={f.id} className="lw__check">
              <input
                type="checkbox"
                checked={falhas.includes(f.id)}
                onChange={(e) => setFalhas((l) => alterna(l, f.id, e.target.checked))}
              />
              {f.nome}
            </label>
          ))}
        </fieldset>
        <fieldset className="lw__group">
          <legend className="lw__legend">O que o seu firmware faz</legend>
          {ESTRATEGIAS.map((f) => (
            <label key={f.id} className="lw__check">
              <input
                type="checkbox"
                checked={est.includes(f.id)}
                onChange={(e) => setEst((l) => alterna(l, f.id, e.target.checked))}
              />
              {f.nome}
            </label>
          ))}
        </fieldset>
        <ol className="emb__reg" aria-live="polite" aria-label="Diário da semana" data-diario>
          {s.eventos.length === 0 && <li>Uma semana tranquila: nada a relatar.</li>}
          {s.eventos.map((ev, k) => (
            <li key={k} className={ev.ruim ? 'emb__err' : undefined}>
              <strong>Dia {ev.dia}:</strong> {ev.texto}
            </li>
          ))}
        </ol>
        <div className="emb__tiles">
          <p className={`emb__tile ${pctEntregue >= 99 ? 'emb__tile--ok' : 'emb__tile--danger'}`}>
            <span>Leituras entregues (meta: 99 %)</span>
            <strong data-entregues>
              {s.entregues} de {s.total}
            </strong>
          </p>
          <p className={`emb__tile ${s.erradas ? 'emb__tile--danger' : 'emb__tile--ok'}`}>
            <span>Leituras erradas no painel (meta: 0)</span>
            <strong data-erradas>{s.erradas}</strong>
          </p>
          <p className={`emb__tile ${s.anos >= 5 ? 'emb__tile--ok' : 'emb__tile--danger'}`}>
            <span>Bateria (meta: 5 anos)</span>
            <strong>
              {s.anos >= 1
                ? `${formatNumber(s.anos, 1)} anos`
                : `${formatNumber(s.anos * 52, 0)} semanas`}
            </strong>
          </p>
        </div>
        <p
          className={`lw__status ${s.pronto ? 'lw__status--ok' : 'lw__status--danger'}`}
          aria-live="polite"
          data-pronto={s.pronto ? 'sim' : 'nao'}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {s.pronto
            ? 'Critérios de pronto cumpridos: a estação aguenta a semana sem você ir ao sítio.'
            : 'Ainda não está pronta. Leia o diário: cada linha vermelha é uma estratégia que falta.'}
        </p>
      </div>
    </section>
  );
}
