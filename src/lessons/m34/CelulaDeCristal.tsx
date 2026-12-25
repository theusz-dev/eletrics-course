/*
 * Lesson 34.3: a twisted nematic cell between two polarizers. The RMS
 * voltage across the cell stands the molecules up and undoes the twist; the
 * curve shows how much light leaves. With DC, the cell works for a while and
 * then degrades, which the status warns about.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { tilt, transmission, twist, V10, V90, type Polarizers } from './cristal';
import '../m00/widget.css';
import './m34.css';

const VMAX = 5;

export default function CelulaDeCristal() {
  const titleId = useId();
  const [v, setV] = useState(0);
  const [pol, setPol] = useState<Polarizers>('cruzados');
  const [drive, setDrive] = useState<'ca' | 'cc'>('ca');
  const t = transmission(v, pol);
  const f = tilt(v);

  // Side view of the cell: five layers of molecules from the bottom glass to the top one.
  const layers = [0, 1, 2, 3, 4];
  const W = 300;
  const H = 200;
  const curve = Array.from({ length: 101 }, (_, i) => {
    const x = (i / 100) * VMAX;
    return `${40 + (x / VMAX) * 240},${170 - transmission(x, pol) * 140}`;
  }).join(' ');

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Cristal líquido</p>
        <h3 className="lw__title" id={titleId}>
          A persiana de moléculas
        </h3>
        <p className="lw__lead">
          Sem tensão, as moléculas giram 90° de um vidro ao outro e levam junto a direção da luz.
          Com tensão, elas ficam em pé e deixam de girar a luz.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__group">
            <span className="lw__legend">Tensão na célula (eficaz)</span>
            <input
              type="range"
              min={0}
              max={VMAX}
              step={0.05}
              value={v}
              onChange={(e) => setV(Number(e.target.value))}
            />
            <output>{formatNumber(v, 2)} V</output>
          </label>
          <fieldset className="lw__group">
            <legend className="lw__legend">Polarizadores</legend>
            <div className="lw__choices">
              {(
                [
                  ['cruzados', 'Cruzados'],
                  ['paralelos', 'Paralelos'],
                ] as const
              ).map(([id, label]) => (
                <label key={id} className="lw__choice">
                  <input
                    type="radio"
                    name={`${titleId}-pol`}
                    checked={pol === id}
                    onChange={() => setPol(id)}
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="lw__group">
            <legend className="lw__legend">Alimentação</legend>
            <div className="lw__choices">
              {(
                [
                  ['ca', 'Alternada (CA)'],
                  ['cc', 'Contínua (CC)'],
                ] as const
              ).map(([id, label]) => (
                <label key={id} className="lw__choice">
                  <input
                    type="radio"
                    name={`${titleId}-ali`}
                    checked={drive === id}
                    onChange={() => setDrive(id)}
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="m34__amostra">
          <svg
            className="m34__tela"
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label={`Célula vista de lado com ${formatNumber(v, 2)} V: as moléculas giram ${formatNumber(twist(v), 0)}° de um vidro ao outro e estão ${formatNumber(f * 100, 0)} % em pé.`}
          >
            <rect x={20} y={20} width={260} height={8} fill="#8ab4ff" opacity={0.5} />
            <rect x={20} y={172} width={260} height={8} fill="#8ab4ff" opacity={0.5} />
            <text x={24} y={16}>
              vidro de cima
            </text>
            <text x={24} y={195}>
              vidro de baixo
            </text>
            {layers.map((k) => {
              const y = 155 - k * 30;
              const angle = ((twist(v) * k) / 4) * (Math.PI / 180);
              const flat = (1 - f) * 16;
              return [40, 90, 140, 190, 240].map((x) => (
                <line
                  key={`${k}-${x}`}
                  x1={x - flat * Math.cos(angle)}
                  y1={y - f * 11 - flat * Math.sin(angle) * 0.35}
                  x2={x + flat * Math.cos(angle)}
                  y2={y + f * 11 + flat * Math.sin(angle) * 0.35}
                  stroke="#ffb84a"
                  strokeWidth={5}
                  strokeLinecap="round"
                />
              ));
            })}
          </svg>
          <div className="lw__group">
            <div
              className="m34__cor"
              style={{
                background: `rgb(${Math.round(250 * t)} ${Math.round(250 * t)} ${Math.round(240 * t)})`,
              }}
              aria-hidden="true"
            />
            <p className="lw__note">O que o olho vê na frente da célula.</p>
          </div>
        </div>
        <svg
          className="m34__tela"
          viewBox="0 0 300 200"
          role="img"
          aria-label={`Curva da luz que passa em função da tensão. Com ${formatNumber(v, 2)} V passa ${formatNumber(t * 100, 0)} % da luz.`}
        >
          <line x1={40} x2={290} y1={170} y2={170} className="m34__grade" />
          <line x1={40} x2={40} y1={20} y2={170} className="m34__grade" />
          <line
            x1={40 + (V10 / VMAX) * 240}
            x2={40 + (V10 / VMAX) * 240}
            y1={20}
            y2={170}
            className="m34__grade"
          />
          <line
            x1={40 + (V90 / VMAX) * 240}
            x2={40 + (V90 / VMAX) * 240}
            y1={20}
            y2={170}
            className="m34__grade"
          />
          <polyline points={curve} className="m34__curva" />
          <circle cx={40 + (v / VMAX) * 240} cy={170 - t * 140} r={5} fill="#ff6a4a" />
          <text x={44} y={186}>
            0 V
          </text>
          <text x={286} y={186} textAnchor="end">
            {VMAX} V
          </text>
          <text x={36} y={30} textAnchor="end">
            luz
          </text>
        </svg>
        <div className="m34__numeros">
          <p className="m34__numero">
            <span>Giro das moléculas</span>
            <strong>{formatNumber(twist(v), 0)}°</strong>
          </p>
          <p className="m34__numero">
            <span>Luz que passa</span>
            <strong data-luz>{formatNumber(t * 100, 0)} %</strong>
          </p>
        </div>
        <div role="status">
          {drive === 'cc' && v > 0 ? (
            <p className="lw__status lw__status--danger">
              Funciona hoje, mas a tensão contínua arrasta os íons do cristal para um lado e
              desgasta o material: a imagem fica marcada e a célula estraga. Todo LCD inverte a
              tensão várias vezes por segundo.
            </p>
          ) : v < V10 ? (
            <p className="lw__status lw__status--ok">
              Abaixo do limiar (cerca de {formatNumber(V10, 1)} V): as moléculas nem se mexem.
            </p>
          ) : v < V90 ? (
            <p className="lw__status lw__status--warn">
              Entre {formatNumber(V10, 1)} V e {formatNumber(V90, 2)} V: tons de cinza.
            </p>
          ) : (
            <p className="lw__status lw__status--ok">Moléculas em pé: a luz atravessa sem girar.</p>
          )}
        </div>
      </div>
    </section>
  );
}
