/*
 * Lesson 30.6: place the router, choose the band, add a mesh node and see
 * the signal in each room of a one-floor house.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import {
  center,
  coverage,
  MESH_MIN,
  MESH_SPOTS,
  QUALITY,
  quality,
  ROUTER_SPOTS,
  throughput,
  WALLS,
  type Band,
} from './wifi';
import '../m00/widget.css';
import './m30.css';

export default function MapaWiFi() {
  const titleId = useId();
  const [router, setRouter] = useState('canto');
  const [band, setBand] = useState<Band>('5');
  const [mesh, setMesh] = useState('nenhum');
  const { rooms, meshLink } = coverage(router, band, mesh);
  const r = ROUTER_SPOTS[router]!.at;
  const m = MESH_SPOTS[mesh];
  const meshOn = meshLink !== null && meshLink >= MESH_MIN;
  const allGood = rooms.every((x) => x.dbm >= -67);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Wi-Fi</p>
        <h3 className="lw__title" id={titleId}>
          Leve o sinal a todos os cômodos
        </h3>
        <p className="lw__lead">
          Casa térrea de 12 m × 9 m, paredes de tijolo e um banheiro com azulejo dos dois lados. O
          número em cada cômodo é o sinal no meio dele, em dBm.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Roteador</legend>
          <div className="lw__choices lw__choices--stack">
            {Object.entries(ROUTER_SPOTS).map(([id, s]) => (
              <label key={id} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-roteador`}
                  checked={router === id}
                  onChange={() => setRouter(id)}
                />
                {s.label}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="lw__group">
          <legend className="lw__legend">Faixa</legend>
          <div className="lw__choices">
            {(['2.4', '5'] as Band[]).map((b) => (
              <label key={b} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-faixa`}
                  checked={band === b}
                  onChange={() => setBand(b)}
                />
                {b === '2.4' ? '2,4 GHz' : '5 GHz'}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="lw__field">
          <span className="lw__legend">Ponto mesh</span>
          <select value={mesh} onChange={(e) => setMesh(e.target.value)}>
            {Object.entries(MESH_SPOTS).map(([id, s]) => (
              <option key={id} value={id}>
                {s ? s.label : 'Nenhum'}
              </option>
            ))}
          </select>
        </label>
        <svg
          className="m30__planta"
          viewBox="-0.3 -0.3 12.6 9.6"
          role="img"
          aria-label={rooms
            .map(
              (x) =>
                `${x.room.label}: ${formatNumber(x.dbm, 0)} dBm, ${QUALITY[quality(x.dbm)].label.toLowerCase()}`,
            )
            .join('; ')}
        >
          {rooms.map((x) => {
            const [x0, y0, x1, y1] = x.room.box;
            const c = center(x.room);
            return (
              <g key={x.room.id} data-comodo={x.room.id} data-dbm={Math.round(x.dbm)}>
                <rect
                  x={x0}
                  y={y0}
                  width={x1 - x0}
                  height={y1 - y0}
                  fill={QUALITY[quality(x.dbm)].color}
                  opacity={0.75}
                />
                <text x={c[0]} y={c[1] - 0.25} textAnchor="middle">
                  {x.room.label}
                </text>
                <text x={c[0]} y={c[1] + 0.35} textAnchor="middle">
                  {formatNumber(x.dbm, 0)} dBm
                </text>
              </g>
            );
          })}
          <rect x={0} y={0} width={12} height={9} fill="none" stroke="#2f3740" strokeWidth={0.2} />
          {WALLS.map((w, i) => (
            <line
              key={i}
              className="m30__parede"
              data-tipo={w.kind}
              x1={w.a[0]}
              y1={w.a[1]}
              x2={w.b[0]}
              y2={w.b[1]}
            />
          ))}
          <circle cx={r[0]} cy={r[1]} r={0.3} fill="#10161c" />
          <circle cx={r[0]} cy={r[1]} r={0.12} fill="#fff" />
          {m && (
            <>
              <line
                x1={r[0]}
                y1={r[1]}
                x2={m.at[0]}
                y2={m.at[1]}
                stroke={meshOn ? '#10161c' : '#c0392b'}
                strokeWidth={0.06}
                strokeDasharray="0.2 0.15"
              />
              <rect
                x={m.at[0] - 0.25}
                y={m.at[1] - 0.25}
                width={0.5}
                height={0.5}
                fill={meshOn ? '#10161c' : '#c0392b'}
              />
            </>
          )}
        </svg>
        <table className="m30__tabela">
          <thead>
            <tr>
              <th>Cômodo</th>
              <th>Sinal</th>
              <th>Celular, típico</th>
            </tr>
          </thead>
          <tbody>
            {rooms.map((x) => (
              <tr key={x.room.id}>
                <td>
                  {x.room.label}
                  {x.from === 'mesh' ? ' (pelo mesh)' : ''}
                </td>
                <td>
                  {formatNumber(x.dbm, 0)} dBm, {QUALITY[quality(x.dbm)].label.toLowerCase()}
                </td>
                <td>{throughput(x.dbm, band) ? `${throughput(x.dbm, band)} Mb/s` : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div role="status">
          {m && !meshOn && (
            <p className="lw__status lw__status--danger" data-mesh="sem-link">
              O ponto mesh recebe só {formatNumber(meshLink!, 0)} dBm do roteador: abaixo de{' '}
              {MESH_MIN} dBm ele não consegue repetir. Aproxime o ponto do roteador.
            </p>
          )}
          {allGood && (
            <p className="lw__status lw__status--ok" data-cobertura="ok">
              Todos os cômodos com pelo menos −67 dBm: bom para vídeo e chamadas.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
