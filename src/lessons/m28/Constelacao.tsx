/*
 * Lesson 28.9: a constellation diagram. Choose the modulation and the
 * signal-to-noise ratio; 600 received symbols scatter around the ideal
 * points, and those that land closer to a neighbour become errors.
 */
import { useId, useMemo, useState } from 'react';
import { formatNumber } from '../m00/formato';
import {
  channelBitRate,
  constellation,
  errorRate,
  receive,
  SCHEMES,
  symbolErrorRate,
  type SchemeId,
} from './constelacao';
import '../m00/widget.css';
import './m28.css';

const S = 300;
const N = 600;

export default function Constelacao() {
  const titleId = useId();
  const [scheme, setScheme] = useState<SchemeId>('qpsk');
  const [snr, setSnr] = useState(14);
  const info = SCHEMES.find((s) => s.id === scheme)!;
  const ideal = constellation(scheme);
  const points = useMemo(() => receive(scheme, snr, N, 7), [scheme, snr]);
  const measured = errorRate(points);
  const theory = symbolErrorRate(scheme, snr);
  const p = (v: number) => S / 2 + (v / 1.7) * (S / 2 - 10);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Modulação digital</p>
        <h3 className="lw__title" id={titleId}>
          Mais bits por símbolo, menos ruído tolerado
        </h3>
        <p className="lw__lead">
          Cada ponto branco é um símbolo possível. Os pontos verdes são o que chegou, com ruído; os
          vermelhos caíram mais perto de um vizinho e viraram erro.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Modulação</legend>
          <div className="lw__choices">
            {SCHEMES.map((s) => (
              <label key={s.id} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-esquema`}
                  checked={scheme === s.id}
                  onChange={() => setScheme(s.id)}
                />
                {s.label}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="lw__group">
          <span className="lw__legend">Relação sinal-ruído</span>
          <input
            type="range"
            min={0}
            max={35}
            step={1}
            value={snr}
            onChange={(e) => setSnr(Number(e.target.value))}
          />
          <output>{snr} dB</output>
        </label>
        <svg
          className="m28__tela"
          viewBox={`0 0 ${S} ${S}`}
          style={{ maxWidth: '22rem', marginInline: 'auto' }}
          role="img"
          aria-label={`Constelação ${info.label} com ${snr} dB de relação sinal-ruído: ${formatNumber(measured * 100, 1)} % dos símbolos errados.`}
        >
          <line x1={0} x2={S} y1={S / 2} y2={S / 2} className="m28__grade" />
          <line x1={S / 2} x2={S / 2} y1={0} y2={S} className="m28__grade" />
          {points.map((r, k) => (
            <circle
              key={k}
              cx={p(r.at[0])}
              cy={p(-r.at[1])}
              r={1.8}
              className={r.sent === r.decided ? 'm28__ponto' : 'm28__ponto m28__ponto--erro'}
            />
          ))}
          {ideal.map(([i, q], k) => (
            <circle key={k} cx={p(i)} cy={p(-q)} r={3.5} className="m28__ideal" />
          ))}
          <text x={S - 6} y={S / 2 - 6} textAnchor="end">
            I
          </text>
          <text x={S / 2 + 6} y={14}>
            Q
          </text>
        </svg>
        <div className="m28__numeros">
          <p className="m28__numero">
            <span>Bits por símbolo</span>
            <strong>{info.bits}</strong>
          </p>
          <p className="m28__numero">
            <span>Símbolos errados (nesta amostra)</span>
            <strong data-erros>{formatNumber(measured * 100, 1)} %</strong>
          </p>
          <p className="m28__numero">
            <span>Taxa de erro teórica</span>
            <strong>
              {theory < 1e-6 ? 'menos de 1 em 1 milhão' : `${formatNumber(theory * 100, 2)} %`}
            </strong>
          </p>
          <p className="m28__numero">
            <span>Num canal de TV de 6 MHz</span>
            <strong>{formatNumber(channelBitRate(info.bits) / 1e6, 0)} Mbit/s</strong>
          </p>
        </div>
        <div role="status">
          {theory > 0.01 ? (
            <p className="lw__status lw__status--danger">
              Erros demais: nem a correção de erros dá conta. Na TV digital, a imagem trava e some.
            </p>
          ) : theory > 1e-5 ? (
            <p className="lw__status lw__status--warn">
              Alguns erros: a correção de erros ainda segura, mas sem folga.
            </p>
          ) : (
            <p className="lw__status lw__status--ok">
              Praticamente sem erros. Dá para tentar uma modulação com mais bits por símbolo.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
