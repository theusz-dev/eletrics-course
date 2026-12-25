/*
 * Lesson 34.2: multiplexing a four-digit display. The segment lines are
 * shared; one digit is on at a time. Choose how many digits, how fast the
 * whole display is scanned and the peak current of each segment. The
 * picture slows the scan down so the eye can follow it.
 */
import { useEffect, useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import {
  averageCurrent,
  commonCurrent,
  digitOnTime,
  flicker,
  PIN_MAX,
  pinsDirect,
  pinsMultiplexed,
  SEGMENT_PEAK_MAX,
} from './multiplex';
import '../m00/widget.css';
import './m34.css';

/** Segments a..g of each digit 0..9, as a bitmask (a = bit 0). */
const DIGITS = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];
const SEGS: [number, number, number, number][] = [
  [6, 0, 26, 0],
  [28, 2, 28, 22],
  [28, 26, 28, 46],
  [6, 48, 26, 48],
  [4, 26, 4, 46],
  [4, 2, 4, 22],
  [6, 24, 26, 24],
];
const NUMBER = '2026';

export default function Multiplexacao() {
  const titleId = useId();
  const [digits, setDigits] = useState(4);
  const [refresh, setRefresh] = useState(100);
  const [peak, setPeak] = useState(20);
  const [active, setActive] = useState(0);
  const state = flicker(refresh);
  const avg = averageCurrent(peak / 1000, digits);
  const common = commonCurrent(peak / 1000);

  // The picture runs 50 times slower than the display, so each digit can be seen.
  useEffect(() => {
    const ms = Math.max(30, (digitOnTime(refresh, digits) * 1000 * 50) | 0);
    const id = window.setInterval(() => setActive((a) => (a + 1) % digits), ms);
    return () => window.clearInterval(id);
  }, [refresh, digits]);

  const text = NUMBER.padStart(digits, '0').slice(-digits);
  const W = 60 + digits * 44;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Multiplexação</p>
        <h3 className="lw__title" id={titleId}>
          Um dígito de cada vez
        </h3>
        <p className="lw__lead">
          Os segmentos iguais de todos os dígitos estão ligados juntos. O microcontrolador acende um
          dígito, troca os segmentos, acende o próximo, e repete. O desenho anda 50 vezes mais
          devagar que o display de verdade.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <fieldset className="lw__group">
            <legend className="lw__legend">Dígitos</legend>
            <div className="lw__choices">
              {[1, 2, 4, 8].map((n) => (
                <label key={n} className="lw__choice">
                  <input
                    type="radio"
                    name={`${titleId}-digitos`}
                    checked={digits === n}
                    onChange={() => {
                      setDigits(n);
                      setActive(0);
                    }}
                  />
                  {n}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="lw__group">
            <span className="lw__legend">Varredura completa</span>
            <input
              type="range"
              min={10}
              max={200}
              step={5}
              value={refresh}
              onChange={(e) => setRefresh(Number(e.target.value))}
            />
            <output>{refresh} vezes por segundo</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Corrente de pico por segmento</span>
            <input
              type="range"
              min={5}
              max={100}
              step={5}
              value={peak}
              onChange={(e) => setPeak(Number(e.target.value))}
            />
            <output>{peak} mA</output>
          </label>
        </div>
        <svg
          className="m34__tela"
          viewBox={`0 0 ${W} 90`}
          role="img"
          aria-label={`Display de ${digits} ${digits === 1 ? 'dígito' : 'dígitos'} mostrando ${text}, um dígito aceso de cada vez.`}
        >
          {[...text].map((ch, i) => {
            const mask = DIGITS[Number(ch)]!;
            const on = i === active || digits === 1;
            return (
              <g key={i} transform={`translate(${30 + i * 44} 20)`}>
                {SEGS.map(([x1, y1, x2, y2], s) => (
                  <line
                    key={s}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    strokeWidth={5}
                    strokeLinecap="round"
                    stroke={mask & (1 << s) && on ? '#ff3b30' : '#2a1614'}
                  />
                ))}
              </g>
            );
          })}
        </svg>
        <div className="m34__numeros">
          <p className="m34__numero">
            <span>Pinos sem multiplexar</span>
            <strong>{pinsDirect(digits)}</strong>
          </p>
          <p className="m34__numero">
            <span>Pinos multiplexando</span>
            <strong data-pinos>{pinsMultiplexed(digits)}</strong>
          </p>
          <p className="m34__numero">
            <span>Cada dígito aceso por</span>
            <strong>{formatNumber(digitOnTime(refresh, digits) * 1000, 1)} ms</strong>
          </p>
          <p className="m34__numero">
            <span>Corrente média por segmento</span>
            <strong data-media>{formatNumber(avg * 1000, 1)} mA</strong>
          </p>
          <p className="m34__numero">
            <span>Corrente no comum, mostrando 8.</span>
            <strong>{formatNumber(common * 1000, 0)} mA</strong>
          </p>
        </div>
        <div role="status" data-cintilacao={state}>
          {state === 'pisca' ? (
            <p className="lw__status lw__status--danger">
              Devagar demais: os dígitos acendem um depois do outro, à vista de todos.
            </p>
          ) : state === 'cintila' ? (
            <p className="lw__status lw__status--warn">
              Cintila: parado, quase não se nota, mas com o olhar de lado ou balançando a cabeça o
              display treme. Passe de 60 vezes por segundo.
            </p>
          ) : peak / 1000 > SEGMENT_PEAK_MAX ? (
            <p className="lw__status lw__status--danger">
              Pico de corrente acima do que um segmento típico aguenta em pulsos. Ele dura menos e
              pode queimar.
            </p>
          ) : common > PIN_MAX ? (
            <p className="lw__status lw__status--ok">
              Sem cintilação. O comum de cada dígito passa de {formatNumber(PIN_MAX * 1000, 0)} mA:
              precisa de um transistor, não direto no pino do microcontrolador.
            </p>
          ) : (
            <p className="lw__status lw__status--ok">Sem cintilação, e o pino aguenta o comum.</p>
          )}
        </div>
      </div>
    </section>
  );
}
