/*
 * Lesson 28.1: the radio services around us, on a logarithmic ruler from
 * 100 kHz to 10 GHz. Pick one to see its band, its channel width, how many
 * channels fit and how long a quarter-wave antenna for it would be.
 */
import { useId, useState } from 'react';
import { formatNumber, formatSI } from '../m00/formato';
import { audioAntenna, centre, channelCount, quarterWave, SERVICES } from './faixas';
import { wavelength } from './sinais';
import '../m00/widget.css';
import './m28.css';

const W = 480;
const H = 110;
const LOG0 = 5; // 100 kHz
const LOG1 = 10; // 10 GHz

const sx = (f: number) => 15 + ((Math.log10(f) - LOG0) / (LOG1 - LOG0)) * (W - 30);

function length(m: number): string {
  if (m >= 1000) return `${formatNumber(m / 1000, 0)} km`;
  if (m >= 1) return `${formatNumber(m, m >= 10 ? 0 : 2)} m`;
  return `${formatNumber(m * 100, 1)} cm`;
}

export default function FaixasDeRadio() {
  const titleId = useId();
  const [id, setId] = useState('fm');
  const s = SERVICES.find((x) => x.id === id)!;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Espectro no Brasil</p>
        <h3 className="lw__title" id={titleId}>
          Quem usa cada faixa
        </h3>
        <p className="lw__lead">
          Escolha um serviço. Repare como a largura do canal e o tamanho da antena mudam com a
          frequência.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Serviço</legend>
          <div className="lw__choices">
            {SERVICES.map((x) => (
              <label key={x.id} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-servico`}
                  checked={id === x.id}
                  onChange={() => setId(x.id)}
                />
                {x.label}
              </label>
            ))}
          </div>
        </fieldset>
        <svg
          className="m28__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Régua de 100 kHz a 10 GHz em escala logarítmica, com ${s.label} destacado entre ${formatSI(s.fMin, 'Hz')} e ${formatSI(s.fMax, 'Hz')}.`}
        >
          <line x1={15} x2={W - 15} y1={60} y2={60} className="m28__grade" />
          {SERVICES.map((x) => (
            <rect
              key={x.id}
              x={sx(x.fMin)}
              width={Math.max(sx(x.fMax) - sx(x.fMin), 3)}
              y={x.id === id ? 34 : 46}
              height={x.id === id ? 40 : 16}
              className={x.id === id ? 'm28__faixa' : 'm28__grade'}
              fill={x.id === id ? undefined : '#2a3034'}
            />
          ))}
          {[1e5, 1e6, 1e7, 1e8, 1e9, 1e10].map((f) => (
            <g key={f}>
              <line x1={sx(f)} x2={sx(f)} y1={56} y2={64} className="m28__grade" />
              <text x={sx(f)} y={90} textAnchor="middle">
                {formatSI(f, 'Hz', 2)}
              </text>
            </g>
          ))}
          <text x={sx(centre(s))} y={26} textAnchor="middle">
            {s.modulation}
          </text>
        </svg>
        <p className="m28__card">{s.use}</p>
        <div className="m28__numeros">
          <p className="m28__numero">
            <span>Faixa</span>
            <strong>
              {formatSI(s.fMin, 'Hz')} a {formatSI(s.fMax, 'Hz')}
            </strong>
          </p>
          <p className="m28__numero">
            <span>Largura de um canal</span>
            <strong data-canal>{formatSI(s.channel, 'Hz')}</strong>
          </p>
          <p className="m28__numero">
            <span>Canais que cabem</span>
            <strong data-canais>{formatNumber(channelCount(s), 0)}</strong>
          </p>
          <p className="m28__numero">
            <span>Comprimento de onda</span>
            <strong>{length(wavelength(centre(s)))}</strong>
          </p>
          <p className="m28__numero">
            <span>Antena de ¼ de onda</span>
            <strong data-antena>{length(quarterWave(s))}</strong>
          </p>
        </div>
        <p className="lw__note">
          Para comparar: uma antena de ¼ de onda para um tom de áudio de 1 kHz, sem portadora, teria{' '}
          {length(audioAntenna())}.
        </p>
      </div>
    </section>
  );
}
