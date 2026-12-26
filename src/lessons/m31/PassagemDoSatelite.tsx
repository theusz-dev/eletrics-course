/*
 * Lesson 31.6: one pass of a low satellite. The elevation rises and falls in
 * a few minutes, and the frequency that arrives slides from above to below
 * the transmitted one (Doppler). Move the cursor through the pass.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { pass } from './passagem';
import '../m00/widget.css';
import './m31.css';

const W = 480;
const H = 200;
const X0 = 40;
const X1 = W - 40;
const Y0 = 14;
const Y1 = H - 28;

const FREQUENCIES = [
  { mhz: 137.9, label: '137,9 MHz (satélite meteorológico)' },
  { mhz: 145.8, label: '145,8 MHz (radioamador, VHF)' },
  { mhz: 437, label: '437 MHz (radioamador, UHF)' },
  { mhz: 2200, label: '2,2 GHz (banda S)' },
];

const khz = (hz: number) => {
  const k = Math.round(hz / 100) / 10;
  return k === 0 ? '0 kHz' : `${k > 0 ? '+' : ''}${formatNumber(k, 1)} kHz`;
};

export default function PassagemDoSatelite() {
  const titleId = useId();
  const [hKm, setH] = useState(500);
  const [maxEl, setMaxEl] = useState(60);
  const [fMHz, setF] = useState(437);
  const [cursor, setCursor] = useState(-0.8);
  const p = pass(hKm, maxEl, fMHz);
  const half = p.durationS / 2;
  const x = (t: number) => X0 + ((t + half) / (2 * half)) * (X1 - X0);
  const yEl = (e: number) => Y1 - (Math.max(e, 0) / 90) * (Y1 - Y0);
  const dMax = Math.max(p.maxDopplerHz, 1) * 1.1;
  const yD = (d: number) => (Y0 + Y1) / 2 - (d / dMax) * ((Y1 - Y0) / 2);
  const now = p.points[Math.round(((cursor + 1) / 2) * (p.points.length - 1))]!;
  const el = p.points
    .map((q) => `${x(q.t).toFixed(1)},${yEl(q.elevationDeg).toFixed(1)}`)
    .join(' ');
  const dop = p.points.map((q) => `${x(q.t).toFixed(1)},${yD(q.dopplerHz).toFixed(1)}`).join(' ');

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Passagem</p>
        <h3 className="lw__title" id={titleId}>
          Siga o satélite de um horizonte ao outro
        </h3>
        <p className="lw__lead">
          Órbita circular, sem contar o giro da Terra. Laranja: elevação; verde: quanto a frequência
          recebida fica acima ou abaixo da transmitida.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Frequência do satélite</span>
            <select value={fMHz} onChange={(e) => setF(Number(e.target.value))}>
              {FREQUENCIES.map((f) => (
                <option key={f.mhz} value={f.mhz}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Altitude</span>
            <input
              type="range"
              min={300}
              max={1200}
              step={10}
              value={hKm}
              onChange={(e) => setH(Number(e.target.value))}
            />
            <output>{formatNumber(hKm, 0)} km</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Elevação máxima da passagem</span>
            <input
              type="range"
              min={5}
              max={90}
              step={1}
              value={maxEl}
              onChange={(e) => setMaxEl(Number(e.target.value))}
            />
            <output>{maxEl}°</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Momento da passagem</span>
            <input
              type="range"
              min={-1}
              max={1}
              step={0.01}
              value={cursor}
              onChange={(e) => setCursor(Number(e.target.value))}
              aria-valuetext={`${formatNumber(now.t / 60, 1)} min do ponto mais alto`}
            />
            <output>
              {now.t < 0 ? '−' : '+'}
              {formatNumber(Math.abs(now.t) / 60, 1)} min
            </output>
          </label>
        </div>
        <svg
          className="m31__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Passagem de ${formatNumber(p.durationS / 60, 1)} minutos com elevação máxima de ${maxEl}°. A frequência recebida começa ${formatNumber(p.maxDopplerHz / 1000, 1)} kHz acima da transmitida e termina o mesmo tanto abaixo.`}
        >
          <line className="m31__grade" x1={X0} x2={X1} y1={yD(0)} y2={yD(0)} />
          <polyline className="m31__curva m31__curva--b" points={el} />
          <polyline className="m31__curva" points={dop} />
          <line className="m31__marca" x1={x(now.t)} x2={x(now.t)} y1={Y0} y2={Y1} />
          <circle className="m31__sat" cx={x(now.t)} cy={yEl(now.elevationDeg)} r={4} />
          <text x={4} y={Y0 + 8}>
            {khz(dMax)}
          </text>
          <text x={4} y={Y1}>
            {khz(-dMax)}
          </text>
          <text x={X0} y={H - 8}>
            nasce
          </text>
          <text x={X1} y={H - 8} textAnchor="end">
            se põe
          </text>
        </svg>
        <div className="m31__numeros">
          <p className="m31__numero">
            <span>Duração</span>
            <strong data-duracao>{formatNumber(p.durationS / 60, 1)} min</strong>
          </p>
          <p className="m31__numero">
            <span>Elevação agora</span>
            <strong>{formatNumber(now.elevationDeg, 0)}°</strong>
          </p>
          <p className="m31__numero">
            <span>Distância agora</span>
            <strong>{formatNumber(now.rangeKm, 0)} km</strong>
          </p>
          <p className="m31__numero">
            <span>Doppler agora</span>
            <strong data-doppler>{khz(now.dopplerHz)}</strong>
          </p>
          <p className="m31__numero">
            <span>Doppler máximo</span>
            <strong data-doppler-max>±{formatNumber(p.maxDopplerHz / 1000, 1)} kHz</strong>
          </p>
          <p className="m31__numero">
            <span>Variação mais rápida</span>
            <strong>{formatNumber(p.maxRateHzS, 0)} Hz/s</strong>
          </p>
        </div>
        <p className="lw__note">
          Frequência que chega agora:{' '}
          <strong>{formatNumber(fMHz + now.dopplerHz / 1e6, 4)} MHz</strong>
        </p>
      </div>
    </section>
  );
}
