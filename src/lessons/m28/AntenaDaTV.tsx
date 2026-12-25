/*
 * Lesson 28.7: from the TV antenna to the TV. Choose where the house is,
 * the antenna, the cable and its length, connectors, splitter and a mast
 * amplifier; follow the level in dBµV step by step to the TV input.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import {
  ANTENNAS,
  budget,
  CABLES,
  GOOD_LEVEL,
  MIN_LEVEL,
  OVERLOAD_LEVEL,
  PLACES,
  SPLITTERS,
  type Installation,
} from './coaxial';
import '../m00/widget.css';
import './m28.css';

const STATUS = {
  'sem-sinal': {
    cls: 'lw__status--danger',
    text: 'Sem sinal. A TV mostra "sinal fraco" ou "sem sinal": abaixo do limiar, o digital não chega nem com chuvisco.',
  },
  instavel: {
    cls: 'lw__status--warn',
    text: 'No limite. A imagem trava, aparecem quadradinhos e o som corta, principalmente com chuva ou vento.',
  },
  bom: { cls: 'lw__status--ok', text: 'Imagem perfeita, com folga para chuva e vento.' },
  saturado: {
    cls: 'lw__status--danger',
    text: 'Sinal forte demais. A entrada da TV satura e a imagem trava como se o sinal fosse fraco. Tire o amplificador.',
  },
} as const;

const db = (x: number) => `${x >= 0 ? '+' : '−'}${formatNumber(Math.abs(x), 1)} dB`;

export default function AntenaDaTV() {
  const titleId = useId();
  const [i, setI] = useState<Installation>({
    place: 'medio',
    antenna: 'interna',
    cable: 'rg6',
    length: 15,
    channel: 28,
    splitter: 1,
    badConnectors: false,
    amplifier: false,
  });
  const set = (next: Partial<Installation>) => setI({ ...i, ...next });
  const b = budget(i);
  const s = STATUS[b.status];

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Antena de TV</p>
        <h3 className="lw__title" id={titleId}>
          Leve o sinal do telhado até a TV
        </h3>
        <p className="lw__lead">
          A TV digital precisa de pelo menos {MIN_LEVEL} dBµV na entrada, e fica estável acima de{' '}
          {GOOD_LEVEL} dBµV (valores típicos). Monte a instalação e siga as contas.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Onde fica a casa</span>
            <select
              value={i.place}
              onChange={(e) => set({ place: e.target.value as Installation['place'] })}
            >
              {PLACES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Antena</span>
            <select
              value={i.antenna}
              onChange={(e) => set({ antenna: e.target.value as Installation['antenna'] })}
            >
              {ANTENNAS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Cabo</span>
            <select value={i.cable} onChange={(e) => set({ cable: e.target.value })}>
              {CABLES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Divisor</span>
            <select
              value={i.splitter}
              onChange={(e) =>
                set({ splitter: Number(e.target.value) as Installation['splitter'] })
              }
            >
              {SPLITTERS.map((p) => (
                <option key={p.n} value={p.n}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Comprimento do cabo</span>
            <input
              type="range"
              min={2}
              max={60}
              step={1}
              value={i.length}
              onChange={(e) => set({ length: Number(e.target.value) })}
            />
            <output>{i.length} m</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Canal de TV (UHF)</span>
            <input
              type="range"
              min={14}
              max={51}
              step={1}
              value={i.channel}
              onChange={(e) => set({ channel: Number(e.target.value) })}
            />
            <output>canal {i.channel}</output>
          </label>
        </div>
        <div className="lw__controls">
          <label className="lw__check">
            <input
              type="checkbox"
              checked={i.badConnectors}
              onChange={(e) => set({ badConnectors: e.target.checked })}
            />
            Conectores mal feitos (malha encostando, pino curto)
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={i.amplifier}
              onChange={(e) => set({ amplifier: e.target.checked })}
            />
            Amplificador de 20 dB no mastro
          </label>
        </div>
        <ol className="m28__passos">
          {b.steps.map((st, k) => (
            <li key={k}>
              <span>{st.label}</span>
              <span>{k === 0 ? `${formatNumber(st.db, 1)} dBµV` : db(st.db)}</span>
            </li>
          ))}
          <li>
            <strong>Na entrada da TV</strong>
            <strong data-nivel>{formatNumber(b.level, 1)} dBµV</strong>
          </li>
        </ol>
        <div role="status" data-situacao={b.status}>
          <p className={`lw__status ${s.cls}`}>{s.text}</p>
          {b.status === 'bom' && b.level > OVERLOAD_LEVEL - 10 && (
            <p className="lw__note">
              Perto de saturar: um amplificador a mais já passaria do ponto.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
