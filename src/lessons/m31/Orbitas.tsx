/*
 * Lesson 31.1: how high a satellite flies decides everything else. Pick an
 * orbit or slide the altitude and see the period, the speed, the time in the
 * Earth's shadow, how long a pass lasts and how long the signal takes.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { EARTH_RADIUS, ORBITS, eclipseFraction, orbitRadius, summary } from './orbita';
import '../m00/widget.css';
import './m31.css';

const W = 300;
const H = 220;
const CX = 150;
const CY = 110;
const MAX_R = 100;

const LOG_MIN = Math.log10(200);
const LOG_MAX = Math.log10(36000);

const minutes = (m: number) => {
  if (m < 120) return `${formatNumber(m, 1)} min`;
  const h = Math.floor(m / 60);
  return `${h} h ${String(Math.round(m - h * 60)).padStart(2, '0')} min`;
};

export default function Orbitas() {
  const titleId = useId();
  const [h, setH] = useState(500);
  const s = summary(h);
  const preset = ORBITS.find((o) => o.hKm === h)?.id ?? '';

  const scale = MAX_R / orbitRadius(h);
  const re = Math.max(EARTH_RADIUS * scale, 6);
  const ro = MAX_R;
  // Shadow: a band behind the Earth, the sun on the left.
  const half = eclipseFraction(h) * Math.PI;
  const sat = { x: CX + ro * Math.cos(-Math.PI / 4), y: CY + ro * Math.sin(-Math.PI / 4) };
  const arc = (r: number, a0: number, a1: number) =>
    `M ${CX + r * Math.cos(a0)} ${CY + r * Math.sin(a0)} A ${r} ${r} 0 0 1 ${CX + r * Math.cos(a1)} ${CY + r * Math.sin(a1)}`;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Órbitas</p>
        <h3 className="lw__title" id={titleId}>
          Quanto mais alto, mais devagar
        </h3>
        <p className="lw__lead">
          Escolha uma órbita ou mude a altitude. Órbitas circulares, sem contar o giro da Terra; o
          tempo na sombra é o maior do ano.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Órbita</legend>
          <div className="lw__choices">
            {ORBITS.map((o) => (
              <label key={o.id} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-orbita`}
                  checked={preset === o.id}
                  onChange={() => setH(o.hKm)}
                />
                {o.label}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="lw__group">
          <span className="lw__legend">Altitude</span>
          <input
            type="range"
            min={LOG_MIN}
            max={LOG_MAX}
            step={0.001}
            value={Math.log10(h)}
            onChange={(e) => setH(Math.round(10 ** Number(e.target.value) / 10) * 10)}
            aria-valuetext={`${formatNumber(h, 0)} km`}
          />
          <output>{formatNumber(h, 0)} km</output>
        </label>
        <svg
          className="m31__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Órbita a ${formatNumber(h, 0)} km de altitude, desenhada em escala com a Terra. O sol vem da esquerda; a parte escura da órbita, atrás da Terra, é o eclipse.`}
        >
          <circle className="m31__sol" cx={12} cy={CY} r={8} />
          <rect className="m31__sombra" x={CX} y={CY - re} width={W - CX} height={2 * re} />
          <circle className="m31__orbita" cx={CX} cy={CY} r={ro} />
          {half > 0 && <path className="m31__marca" d={arc(ro, -half, half)} fill="none" />}
          <circle className="m31__terra" cx={CX} cy={CY} r={re} />
          <circle className="m31__sat" cx={sat.x} cy={sat.y} r={4} />
          <text x={4} y={H - 8}>
            em escala; tracejado vermelho: trecho em eclipse
          </text>
        </svg>
        <div className="m31__numeros">
          <p className="m31__numero">
            <span>Uma volta</span>
            <strong data-periodo>{minutes(s.periodMin)}</strong>
          </p>
          <p className="m31__numero">
            <span>Velocidade</span>
            <strong>{formatNumber(s.speedKmS * 3600, 0)} km/h</strong>
          </p>
          <p className="m31__numero">
            <span>Na sombra, por volta</span>
            <strong data-eclipse>{minutes(s.eclipseMin)}</strong>
          </p>
          <p className="m31__numero">
            <span>Voltas por dia</span>
            <strong>{formatNumber(s.orbitsPerDay, 1)}</strong>
          </p>
          <p className="m31__numero">
            <span>Passagem mais longa, acima de 10°</span>
            <strong data-passagem>
              {Number.isFinite(s.passMin) ? minutes(s.passMin) : 'parado no céu'}
            </strong>
          </p>
          <p className="m31__numero">
            <span>Sinal ida e volta, na vertical</span>
            <strong>{formatNumber(s.roundTripMs, 1)} ms</strong>
          </p>
        </div>
      </div>
    </section>
  );
}
