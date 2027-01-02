/*
 * Lesson 38.5: configure PA5 through its registers, wire something to it
 * and read voltage, current and the input register.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import { formatNumber } from '../m00/formato';
import {
  configCode,
  simulatePin,
  type Load,
  type Mode,
  type OType,
  type PinConfig,
  type Pull,
} from './gpio';
import Palco from '../embarcados/Palco';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m38.css';

const MODES: readonly [Mode, string][] = [
  ['entrada', '00: entrada'],
  ['saida', '01: saída'],
  ['af', '10: função alternativa'],
  ['analogico', '11: analógico'],
];
const LOADS: readonly [Load, string][] = [
  ['nada', 'Nada ligado'],
  ['led-gnd', 'LED e 330 Ω para o GND'],
  ['led-vcc', 'LED e 330 Ω para o 3,3 V'],
  ['botao', 'Botão para o GND'],
  ['barramento', 'Linha compartilhada com pull-up de 4,7 kΩ'],
];

export default function PinoPorRegistrador({ poster }: { poster?: string }) {
  const titleId = useId();
  const ids = [useId(), useId(), useId(), useId()];
  const [c, setC] = useState<PinConfig>({
    mode: 'saida',
    otype: 'push-pull',
    pull: 'nenhum',
    odr: 1,
    pressed: false,
  });
  const [load, setLoad] = useState<Load>('led-gnd');
  const set = (p: Partial<PinConfig>) => setC((x) => ({ ...x, ...p }));
  const r = simulatePin(c, load);
  const drives = c.mode === 'saida' || c.mode === 'af';
  const v = r.voltage === null ? 'flutuando' : `${formatNumber(r.voltage, 2)} V`;

  const ledLit = (load === 'led-gnd' || load === 'led-vcc') && r.ledCurrent > 0.0005;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">GPIO</p>
        <h3 className="lw__title" id={titleId}>
          O pino PA5 por dentro dos registradores
        </h3>
        <p className="lw__lead">
          Escolha os campos de MODER, OTYPER e PUPDR, o nível de saída e o que está ligado ao pino.
          Veja a tensão, a corrente e o que o IDR lê.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="cortex-board"
          props={{ led: ledLit ? 1 : 0, focus: 'nenhum', button: load === 'botao' && c.pressed }}
          label="A placa de estudo"
          description={`Placa de estudo com o LED do PA5 ${ledLit ? 'aceso' : 'apagado'}.`}
          poster={poster}
          height={340}
          caption={
            load === 'led-gnd' || load === 'led-vcc'
              ? `O LED ligado ao PA5 está ${ledLit ? 'aceso' : 'apagado'}.`
              : 'O LED da placa foi desconectado do PA5 para dar lugar a outra carga.'
          }
        />
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field" htmlFor={ids[0]}>
            <span className="lw__legend">MODER5</span>
            <select
              id={ids[0]}
              value={c.mode}
              onChange={(e) => set({ mode: e.target.value as Mode })}
            >
              {MODES.map(([m, l]) => (
                <option key={m} value={m}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field" htmlFor={ids[1]}>
            <span className="lw__legend">OTYPER5</span>
            <select
              id={ids[1]}
              value={c.otype}
              disabled={!drives}
              onChange={(e) => set({ otype: e.target.value as OType })}
            >
              <option value="push-pull">0: push-pull</option>
              <option value="open-drain">1: open-drain</option>
            </select>
          </label>
          <label className="lw__field" htmlFor={ids[2]}>
            <span className="lw__legend">PUPDR5</span>
            <select
              id={ids[2]}
              value={c.pull}
              onChange={(e) => set({ pull: e.target.value as Pull })}
            >
              <option value="nenhum">00: sem pull</option>
              <option value="up">01: pull-up</option>
              <option value="down">10: pull-down</option>
            </select>
          </label>
          <label className="lw__field" htmlFor={ids[3]}>
            <span className="lw__legend">Ligado ao pino</span>
            <select id={ids[3]} value={load} onChange={(e) => setLoad(e.target.value as Load)}>
              {LOADS.map(([m, l]) => (
                <option key={m} value={m}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="m38__row">
          <div className="emb__tabs" role="group" aria-label="Nível de saída (ODR5)">
            <button
              type="button"
              className="lw__btn"
              aria-pressed={c.odr === 0}
              disabled={!drives}
              onClick={() => set({ odr: 0 })}
            >
              Saída em 0
            </button>
            <button
              type="button"
              className="lw__btn"
              aria-pressed={c.odr === 1}
              disabled={!drives}
              onClick={() => set({ odr: 1 })}
            >
              Saída em 1
            </button>
          </div>
          {(load === 'botao' || load === 'barramento') && (
            <label className="lw__check">
              <input
                type="checkbox"
                checked={c.pressed}
                onChange={(e) => set({ pressed: e.target.checked })}
              />
              {load === 'botao' ? 'Botão apertado' : 'Outro dispositivo puxa a linha para 0'}
            </label>
          )}
        </div>
        <CodeListing code={configCode(c).join('\n')} label="Configuração em C" />
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Tensão no pino</span>
            <strong data-tensao={r.voltage === null ? 'flutuando' : r.voltage.toFixed(2)}>
              {v}
            </strong>
          </p>
          <p className={`emb__tile ${r.danger ? 'emb__tile--danger' : ''}`}>
            <span>Corrente do pino</span>
            <strong data-perigo={r.danger ? 'sim' : 'nao'}>
              {formatNumber(Math.abs(r.pinCurrent) * 1000, 1)} mA
            </strong>
          </p>
          <p className="emb__tile">
            <span>IDR5 lê</span>
            <strong data-idr={String(r.idr)}>
              {r.idr === 'indefinido' ? '0 ou 1, ao acaso' : r.idr}
            </strong>
          </p>
          {(load === 'led-gnd' || load === 'led-vcc') && (
            <p className={`emb__tile ${r.ledCurrent > 0.0005 ? 'emb__tile--ok' : ''}`}>
              <span>LED</span>
              <strong data-led={r.ledCurrent > 0.0005 ? 'aceso' : 'apagado'}>
                {r.ledCurrent > 0.0005 ? 'Aceso' : 'Apagado'}
              </strong>
            </p>
          )}
        </div>
        {r.notes.length > 0 && (
          <div
            className={`lw__status ${r.danger ? 'lw__status--danger' : r.idr === 'indefinido' ? 'lw__status--warn' : 'lw__status--ok'}`}
            aria-live="polite"
          >
            <span className="lw__status-dot" aria-hidden="true" />
            <span>{r.notes.join(' ')}</span>
          </div>
        )}
      </div>
    </section>
  );
}
