/*
 * Lesson 49.9: one week of the LoRaWAN field station. Turn on faults, pick
 * the firmware strategies and check the "done" criteria of the workshop.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { ESTRATEGIAS, FALHAS, simularSemana, type EstrategiaId, type FalhaId } from './estacao';
import Palco from '../embarcados/Palco';
import '../m00/widget.css';
import '../embarcados/embarcados.css';

function alterna<T>(lista: T[], x: T, on: boolean): T[] {
  return on ? [...lista, x] : lista.filter((y) => y !== x);
}

/** What the station looks like on a given day of the week. */
function cena(dia: number, falhas: FalhaId[], est: EstrategiaId[]) {
  const fora = falhas.includes('reset') && !est.includes('sessao') && dia >= 4;
  const solto = falhas.includes('sensor') && dia === 5;
  const chuva = dia === 1 || dia === 6;
  const gateway = falhas.includes('gateway') && dia === 2;
  const direto = falhas.includes('downlink') && !est.includes('validar') && dia >= 3;
  return {
    props: {
      state: fora ? 'fora' : 'transmitindo',
      probe: !solto,
      rain: chuva,
      moisture: [0.9, 0.7, 0.5, 0.35, 0.2, 1, 0.8][dia - 1]!,
    },
    texto: fora
      ? `Fora da rede, com a luz vermelha acesa.${solto ? ' O fio do sensor de solo também está solto.' : ''}`
      : solto
        ? 'O fio do sensor de solo está solto, mas o rádio continua transmitindo.'
        : gateway
          ? 'A estação transmite, e o gateway está sem internet por 12 h.'
          : direto
            ? 'O rádio transmite sem parar e gasta as pilhas.'
            : chuva
              ? 'Dia de chuva: o pluviômetro conta e o solo escurece.'
              : 'Tudo normal: mede e transmite a cada 15 minutos.',
  };
}

export default function EstacaoComFalhas({ poster }: { poster?: string }) {
  const titleId = useId();
  const [falhas, setFalhas] = useState<FalhaId[]>(FALHAS.map((f) => f.id));
  const [est, setEst] = useState<EstrategiaId[]>([]);
  const [dia, setDia] = useState(1);
  const c = cena(dia, falhas, est);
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
        <Palco
          part="field-station"
          props={c.props}
          label="Estação de campo"
          description={`Estação num poste, com antena, pluviômetro e sensor enterrado, no dia ${dia}. ${c.texto}`}
          poster={poster}
          height={420}
          caption={`Dia ${dia}. ${c.texto}`}
        />
        <div className="emb__tabs" role="group" aria-label="Dia da semana">
          {[1, 2, 3, 4, 5, 6, 7].map((d) => (
            <button
              key={d}
              type="button"
              className="lw__btn"
              aria-pressed={dia === d}
              onClick={() => setDia(d)}
            >
              Dia {d}
            </button>
          ))}
        </div>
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
