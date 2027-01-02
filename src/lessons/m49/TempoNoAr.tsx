/*
 * Lesson 49.5: choose the spreading factor, bandwidth, payload and
 * environment; see the chirps, the time on air, the sensitivity and the
 * estimated range.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import {
  AMBIENTES,
  LORAWAN_OVERHEAD,
  SFS,
  alcance,
  chirp,
  sensibilidade,
  taxaDeBits,
  tempoDeSimbolo,
  tempoNoAr,
  type Ambiente,
  type BW,
  type SF,
} from './lora';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m49.css';

const ms = (s: number) => `${formatNumber(s * 1000, s < 0.1 ? 1 : 0)} ms`;
const SIMBOLOS = [0, 0.6, 0.25, 0.85];

export default function TempoNoAr() {
  const titleId = useId();
  const [sf, setSf] = useState<SF>(7);
  const [bw, setBw] = useState<BW>(125);
  const [bytes, setBytes] = useState(4);
  const [amb, setAmb] = useState<Ambiente>('suburbano');

  const pl = bytes + LORAWAN_OVERHEAD;
  const toa = tempoNoAr({ sf, bw, pl });
  const km = alcance({ sf, bw, potencia: 14, ganhos: 4, margem: 10, ambiente: amb });
  const acima400 = toa > 0.4;

  // Chirp drawing: 4 symbols of the chosen SF, time scaled to SF12 so slower looks longer.
  const larguraSimbolo = (tempoDeSimbolo(sf, bw) / tempoDeSimbolo(12, 125)) * 240;
  const pts = SIMBOLOS.map((v, k) =>
    chirp(v * 2 ** sf, sf)
      .map(
        (f, i, arr) =>
          `${k * larguraSimbolo + (i / (arr.length - 1)) * larguraSimbolo},${54 - f * 48}`,
      )
      .join(' '),
  );

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">LoRa</p>
        <h3 className="lw__title" id={titleId}>
          Tempo no ar e alcance para cada fator de espalhamento
        </h3>
        <p className="lw__lead">
          Rádio de 14 dBm, antenas de 2 dBi dos dois lados, gateway a 30 m de altura e 10 dB de
          margem para chuva e folhas. Modelo de Okumura-Hata em 915 MHz.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Fator de espalhamento</span>
            <select value={sf} onChange={(e) => setSf(Number(e.target.value) as SF)}>
              {SFS.map((s) => (
                <option key={s} value={s}>
                  SF{s}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Largura de banda</span>
            <select value={bw} onChange={(e) => setBw(Number(e.target.value) as BW)}>
              <option value={125}>125 kHz</option>
              <option value={500}>500 kHz</option>
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Ambiente</span>
            <select value={amb} onChange={(e) => setAmb(e.target.value as Ambiente)}>
              {AMBIENTES.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nome}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="lw__range">
          <span className="lw__range-head">
            <span>Bytes da aplicação (+ 13 do LoRaWAN)</span>
            <output className="emb__mono">{bytes} B</output>
          </span>
          <input
            type="range"
            min={1}
            max={51}
            value={bytes}
            onChange={(e) => setBytes(Number(e.target.value))}
          />
        </label>
        <div className="emb__scroll" tabIndex={0} aria-label="Chirps">
          <svg
            className="z49__chirp"
            viewBox="0 0 960 60"
            role="img"
            aria-label={`Quatro símbolos em SF${sf}: cada um é uma rampa de frequência que começa num ponto diferente. Um símbolo dura ${ms(tempoDeSimbolo(sf, bw))}.`}
          >
            <line x1={0} y1={54} x2={960} y2={54} className="z49__axis" />
            {pts.map((p, k) => (
              <polyline key={k} points={p} className="z49__chirp-line" />
            ))}
          </svg>
        </div>
        <p className="emb__legend">
          <span>Frequência (vertical) contra tempo: quatro símbolos</span>
        </p>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Um símbolo</span>
            <strong>{ms(tempoDeSimbolo(sf, bw))}</strong>
          </p>
          <p className={`emb__tile ${acima400 ? 'emb__tile--warn' : ''}`}>
            <span>Tempo no ar ({pl} bytes)</span>
            <strong data-toa>{ms(toa)}</strong>
          </p>
          <p className="emb__tile">
            <span>Taxa útil</span>
            <strong>{formatNumber(taxaDeBits(sf, bw), 0)} bit/s</strong>
          </p>
          <p className="emb__tile">
            <span>Sensibilidade</span>
            <strong data-sensibilidade>{formatNumber(sensibilidade(sf, bw), 1)} dBm</strong>
          </p>
          <p className="emb__tile emb__tile--ok">
            <span>Alcance estimado</span>
            <strong data-alcance>{formatNumber(km, 1)} km</strong>
          </p>
        </div>
        <p
          className={`lw__status ${acima400 ? 'lw__status--warn' : 'lw__status--ok'}`}
          aria-live="polite"
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {acima400
            ? 'Mais de 400 ms no ar: na AU915 com limite de permanência ligado, esse quadro não pode subir. Reduza o SF ou os bytes.'
            : 'Cabe no limite de 400 ms de permanência da AU915.'}
        </p>
      </div>
    </section>
  );
}
