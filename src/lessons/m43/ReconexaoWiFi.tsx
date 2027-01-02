/*
 * Lesson 43.2: the access point goes away. Fixed retry vs exponential
 * backoff with jitter, for one device and for a fleet of 500.
 */
import { useId, useState } from 'react';
import { simulateWifi, attemptTimes, OUTAGE_START_S, type Strategy } from './wifi';
import { formatNumber } from '../m00/formato';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m43.css';

const OUTAGES = [
  { s: 30, name: '30 segundos' },
  { s: 180, name: '3 minutos' },
  { s: 1200, name: '20 minutos' },
];

export default function ReconexaoWiFi() {
  const titleId = useId();
  const outId = useId();
  const qId = useId();
  const [outageS, setOutage] = useState(180);
  const [strategy, setStrategy] = useState<Strategy>('fixo');
  const [queueCap, setQueue] = useState(8);
  const sc = { outageS, strategy, queueCap, fleet: 500 };
  const r = simulateWifi(sc);
  const times = attemptTimes(sc, 1);
  const total = OUTAGE_START_S + outageS + 90;
  const W = 600;
  const x = (t: number) => (t / total) * W;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Wi-Fi</p>
        <h3 className="lw__title" id={titleId}>
          O roteador some: tentar sem parar ou esperar?
        </h3>
        <p className="lw__lead">
          O sensor faz uma medida a cada 10 s. Cada tentativa de conexão liga o rádio por 1,5 s. O
          mesmo firmware roda em 500 aparelhos do mesmo prédio.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tabs" role="group" aria-label="Estratégia de reconexão">
          <button
            type="button"
            className="lw__btn"
            aria-pressed={strategy === 'fixo'}
            onClick={() => setStrategy('fixo')}
          >
            Tentar a cada segundo
          </button>
          <button
            type="button"
            className="lw__btn"
            aria-pressed={strategy === 'exponencial'}
            onClick={() => setStrategy('exponencial')}
          >
            Espera crescente com sorteio
          </button>
        </div>
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field" htmlFor={outId}>
            <span className="lw__legend">Tempo sem Wi-Fi</span>
            <select id={outId} value={outageS} onChange={(e) => setOutage(Number(e.target.value))}>
              {OUTAGES.map((o) => (
                <option key={o.s} value={o.s}>
                  {o.name}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field" htmlFor={qId}>
            <span className="lw__legend">Medidas guardadas na RAM</span>
            <select id={qId} value={queueCap} onChange={(e) => setQueue(Number(e.target.value))}>
              {[8, 32, 128].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="emb__scroll" tabIndex={0} role="region" aria-label="Tentativas de conexão">
          <svg
            className="m43__svg"
            viewBox={`0 0 ${W} 60`}
            role="img"
            aria-label={`${r.attempts} tentativas de conexão`}
          >
            <rect
              x={x(OUTAGE_START_S)}
              y={8}
              width={x(outageS)}
              height={30}
              fill="var(--danger-soft)"
              stroke="var(--danger-border)"
            />
            <text x={x(OUTAGE_START_S) + 4} y={27} fontSize="11" fill="currentColor">
              sem Wi-Fi
            </text>
            {times.map((t, i) => (
              <line
                key={i}
                x1={x(t)}
                x2={x(t)}
                y1={40}
                y2={54}
                stroke="var(--diagram)"
                strokeWidth={1}
              />
            ))}
            <line x1={0} x2={W} y1={54} y2={54} stroke="var(--border)" />
          </svg>
        </div>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Tentativas de conexão</span>
            <strong data-tentativas={r.attempts}>{formatNumber(r.attempts, 0)}</strong>
          </p>
          <p className="emb__tile">
            <span>Tempo com o rádio ligado procurando</span>
            <strong>{formatNumber(r.radioS, 1)} s</strong>
          </p>
          <p className="emb__tile">
            <span>Atraso para reconectar depois que o Wi-Fi volta</span>
            <strong data-atraso={r.reconnectDelayS}>{formatNumber(r.reconnectDelayS, 1)} s</strong>
          </p>
          <p className={`emb__tile ${r.lost ? 'emb__tile--danger' : 'emb__tile--ok'}`}>
            <span>Medidas perdidas</span>
            <strong data-perdidas={r.lost}>
              {r.lost} de {r.readings}
            </strong>
          </p>
          <p
            className={`emb__tile ${r.peakPerSecond > 100 ? 'emb__tile--danger' : 'emb__tile--ok'}`}
          >
            <span>Aparelhos conectando no mesmo segundo, na volta</span>
            <strong data-pico={r.peakPerSecond}>{r.peakPerSecond}</strong>
          </p>
        </div>
        <p className="lw__note">
          Cada risco azul é uma tentativa. Tentar sem parar reconecta na hora, mas gasta bateria e,
          numa frota, derruba o roteador ou o servidor na volta. A espera crescente com sorteio
          espalha os aparelhos.
        </p>
      </div>
    </section>
  );
}
