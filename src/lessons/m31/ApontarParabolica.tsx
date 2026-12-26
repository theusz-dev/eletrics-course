/*
 * Lesson 31.7: where to point the dish. Choose the city and the satellite's
 * position over the equator; the rose shows the azimuth from true north and
 * the arc the elevation above the horizon.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { CITIES, compass, pointingFrom, type CityId } from './parabolica';
import '../m00/widget.css';
import './m31.css';

const W = 420;
const H = 200;

export default function ApontarParabolica() {
  const titleId = useId();
  const [city, setCity] = useState<CityId>('sao-paulo');
  const [west, setWest] = useState(70);
  const p = pointingFrom(city, -west);
  const az = (p.azimuthDeg * Math.PI) / 180;
  const el = (p.elevationDeg * Math.PI) / 180;
  const rose = { x: 100, y: 100, r: 70 };
  const side = { x: 250, y: 160, r: 120 };
  const delayMs = (p.rangeKm / 299792.458) * 1000;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Apontamento</p>
        <h3 className="lw__title" id={titleId}>
          Para onde apontar a parabólica
        </h3>
        <p className="lw__lead">
          Azimute medido a partir do norte verdadeiro, no sentido horário. A bússola aponta para o
          norte magnético: corrija a diferença da sua cidade.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Cidade</span>
            <select value={city} onChange={(e) => setCity(e.target.value as CityId)}>
              {CITIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Posição do satélite</span>
            <input
              type="range"
              min={30}
              max={100}
              step={0.5}
              value={west}
              onChange={(e) => setWest(Number(e.target.value))}
              aria-valuetext={`${formatNumber(west, 1)} graus oeste`}
            />
            <output>{formatNumber(west, 1)}° O</output>
          </label>
        </div>
        <svg
          className="m31__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Visto de cima, a antena aponta para ${compass(p.azimuthDeg)}, azimute de ${formatNumber(p.azimuthDeg, 0)} graus. De lado, ela fica inclinada ${formatNumber(p.elevationDeg, 0)} graus acima do horizonte.`}
        >
          <circle className="m31__orbita" cx={rose.x} cy={rose.y} r={rose.r} />
          {['N', 'L', 'S', 'O'].map((n, i) => (
            <text
              key={n}
              x={rose.x + (rose.r + 10) * Math.sin((i * Math.PI) / 2)}
              y={rose.y - (rose.r + 10) * Math.cos((i * Math.PI) / 2) + 4}
              textAnchor="middle"
            >
              {n}
            </text>
          ))}
          <line
            className="m31__raia m31__raia--b"
            x1={rose.x}
            y1={rose.y}
            x2={rose.x + rose.r * Math.sin(az)}
            y2={rose.y - rose.r * Math.cos(az)}
          />
          <text x={rose.x} y={H - 6} textAnchor="middle">
            visto de cima
          </text>
          <line className="m31__grade" x1={side.x - 10} x2={W - 10} y1={side.y} y2={side.y} />
          <path
            className="m31__curva m31__curva--c"
            d={`M ${side.x + 40} ${side.y} A 40 40 0 0 0 ${side.x + 40 * Math.cos(el)} ${side.y - 40 * Math.sin(el)}`}
          />
          <line
            className="m31__raia m31__raia--b"
            x1={side.x}
            y1={side.y}
            x2={side.x + side.r * Math.cos(el)}
            y2={side.y - side.r * Math.sin(el)}
          />
          <text x={side.x + 46} y={side.y - 6}>
            {formatNumber(p.elevationDeg, 0)}°
          </text>
          <text x={side.x + 60} y={H - 6} textAnchor="middle">
            de lado
          </text>
        </svg>
        <div className="m31__numeros">
          <p className="m31__numero">
            <span>Azimute (norte verdadeiro)</span>
            <strong data-azimute>{formatNumber(p.azimuthDeg, 0)}°</strong>
          </p>
          <p className="m31__numero">
            <span>Direção</span>
            <strong data-direcao>{compass(p.azimuthDeg)}</strong>
          </p>
          <p className="m31__numero">
            <span>Elevação</span>
            <strong data-elevacao>{formatNumber(p.elevationDeg, 0)}°</strong>
          </p>
          <p className="m31__numero">
            <span>Distância</span>
            <strong>{formatNumber(p.rangeKm, 0)} km</strong>
          </p>
          <p className="m31__numero">
            <span>Atraso da descida</span>
            <strong>{formatNumber(delayMs, 0)} ms</strong>
          </p>
        </div>
        {p.elevationDeg < 15 && (
          <p className="lw__note" role="note">
            Elevação baixa: prédios, árvores e morros na direção do satélite bloqueiam o sinal com
            facilidade, e a chuva atravessa mais atmosfera.
          </p>
        )}
      </div>
    </section>
  );
}
