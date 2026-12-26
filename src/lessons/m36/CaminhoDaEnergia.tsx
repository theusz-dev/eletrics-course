/*
 * Lesson 36.1: walk the path of the energy stage by stage and watch the
 * voltage and the current of the same 300 MW change on the way.
 */
import { useId, useState } from 'react';
import { formatNumber, formatSI } from '../m00/formato';
import { STAGES, stageCurrent } from './rede';
import '../m00/widget.css';
import './m36.css';

const POWER = 300e6;
const W = 640;
const H = 190;
const LOG_MIN = Math.log10(100);
const LOG_MAX = Math.log10(600_000);
const y = (v: number) => H - 30 - ((Math.log10(v) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * (H - 60);
const x = (i: number) => 40 + (i * (W - 70)) / (STAGES.length - 1);

const voltageLabel = (v: number) => formatSI(v, 'V', 3);

export default function CaminhoDaEnergia() {
  const titleId = useId();
  const [i, setI] = useState(0);
  const s = STAGES[i]!;
  // Past the pole transformer the current is per house, not for the whole city.
  const current = s.voltage >= 13_800 ? stageCurrent(POWER, s.voltage) : null;
  const path = STAGES.map((st, k) => `${k ? 'L' : 'M'}${x(k)},${y(st.voltage)}`).join(' ');

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">O caminho da energia</p>
        <h3 className="lw__title" id={titleId}>
          Siga a energia da usina até a tomada
        </h3>
        <p className="lw__lead">
          Escolha uma etapa. O gráfico mostra a tensão em cada uma, numa escala que multiplica por
          10 a cada degrau.
        </p>
      </div>
      <div className="lw__body">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="m36__tela"
          role="img"
          aria-label={`Tensão ao longo do caminho: ${STAGES.map((st) => `${st.label}, ${voltageLabel(st.voltage)}`).join('; ')}.`}
        >
          {[127, 1_000, 13_800, 138_000, 500_000].map((v) => (
            <g key={v}>
              <line x1={30} x2={W - 20} y1={y(v)} y2={y(v)} className="m36__grade" />
              <text x={W - 22} y={y(v) - 4} textAnchor="end">
                {voltageLabel(v)}
              </text>
            </g>
          ))}
          <path d={path} className="m36__curva" />
          {STAGES.map((st, k) => (
            <circle
              key={st.id}
              cx={x(k)}
              cy={y(st.voltage)}
              r={k === i ? 7 : 4}
              className={k === i ? 'm36__perigo' : 'm36__ponto'}
            />
          ))}
          <text x={x(i)} y={H - 10} textAnchor="middle" className="m36__forte">
            {i + 1}. {s.label}
          </text>
        </svg>
        <fieldset className="lw__group">
          <legend className="lw__legend">Etapa</legend>
          <div className="lw__choices">
            {STAGES.map((st, k) => (
              <label key={st.id} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-etapa`}
                  checked={i === k}
                  onChange={() => setI(k)}
                />
                {k + 1}. {st.label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="m36__numeros">
          <p className="m36__numero">
            <span>Tensão entre fases</span>
            <strong data-tensao>{voltageLabel(s.voltage)}</strong>
          </p>
          <p className="m36__numero">
            <span>Corrente para 300 MW</span>
            <strong data-corrente>
              {current === null ? 'por casa' : `${formatNumber(Math.round(current), 0)} A`}
            </strong>
          </p>
          <p className="m36__numero">
            <span>Quem cuida</span>
            <strong style={{ fontSize: '0.9375rem', fontFamily: 'inherit' }}>{s.who}</strong>
          </p>
        </div>
        <p className="m36__card" aria-live="polite">
          <span>
            <strong>{s.where}.</strong> {s.what}
          </span>
        </p>
        <p className="lw__note">
          Valores típicos da rede brasileira. 300 MW é perto do consumo de uma cidade de meio milhão
          de habitantes no horário de pico.
        </p>
      </div>
    </section>
  );
}
