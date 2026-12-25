/*
 * Lesson 28.8: will this radio link work? Choose the radio, the distance,
 * the antenna heights and what is in the way. The profile shows the Earth's
 * bulge, the line of sight and the first Fresnel zone; the numbers show the
 * path loss, the received power and the margin over the sensitivity.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { link, MARGIN_DB, OBSTACLES, RADIOS, type Link } from './enlace';
import '../m00/widget.css';
import './m28.css';

const W = 480;
const H = 190;
const X0 = 30;
const X1 = W - 30;
const GROUND = H - 30;

export default function AlcanceDoRadio() {
  const titleId = useId();
  const [l, setL] = useState<Link>({ radio: 'ht', dKm: 3, h1: 1.5, h2: 1.5, obstacle: 'casas' });
  const set = (next: Partial<Link>) => setL({ ...l, ...next });
  const r = link(l);
  const radio = RADIOS.find((x) => x.id === l.radio)!;

  // Vertical scale: metres above the chord between the two ground points.
  const top = Math.max(l.h1, l.h2, r.bulge + r.fresnel, 2) * 1.25;
  const y = (m: number) => GROUND - (m / top) * (GROUND - 20);
  const ground: string[] = [];
  const upper: string[] = [];
  const lower: string[] = [];
  for (let k = 0; k <= 60; k++) {
    const u = k / 60;
    const x = X0 + u * (X1 - X0);
    const bulge = 4 * r.bulge * u * (1 - u);
    ground.push(`${x.toFixed(1)},${y(bulge).toFixed(1)}`);
    const los = l.h1 + (l.h2 - l.h1) * u;
    const f = r.fresnel * 2 * Math.sqrt(u * (1 - u));
    upper.push(`${x.toFixed(1)},${y(los + f).toFixed(1)}`);
    lower.push(`${x.toFixed(1)},${y(los - f).toFixed(1)}`);
  }

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Enlace de rádio</p>
        <h3 className="lw__title" id={titleId}>
          O sinal chega do outro lado?
        </h3>
        <p className="lw__lead">
          Um enlace funciona bem quando o sinal recebido passa da sensibilidade do rádio com pelo
          menos {MARGIN_DB} dB de folga. Potências e sensibilidades são típicas.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Rádio</span>
            <select
              value={l.radio}
              onChange={(e) => set({ radio: e.target.value as Link['radio'] })}
            >
              {RADIOS.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">No caminho</span>
            <select
              value={l.obstacle}
              onChange={(e) => set({ obstacle: e.target.value as Link['obstacle'] })}
            >
              {OBSTACLES.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Distância</span>
            <input
              type="range"
              min={0.2}
              max={40}
              step={0.2}
              value={l.dKm}
              onChange={(e) => set({ dKm: Number(e.target.value) })}
            />
            <output>{formatNumber(l.dKm, 1)} km</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Altura da antena A</span>
            <input
              type="range"
              min={1.5}
              max={60}
              step={0.5}
              value={l.h1}
              onChange={(e) => set({ h1: Number(e.target.value) })}
            />
            <output>{formatNumber(l.h1, 1)} m</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Altura da antena B</span>
            <input
              type="range"
              min={1.5}
              max={60}
              step={0.5}
              value={l.h2}
              onChange={(e) => set({ h2: Number(e.target.value) })}
            />
            <output>{formatNumber(l.h2, 1)} m</output>
          </label>
        </div>
        <svg
          className="m28__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Perfil do enlace de ${formatNumber(l.dKm, 1)} km: a curvatura da Terra sobe ${formatNumber(r.bulge, 1)} m no meio do caminho, e a primeira zona de Fresnel tem ${formatNumber(r.fresnel, 1)} m de raio. ${r.beyondHorizon ? 'O outro lado está além do horizonte de rádio.' : ''}`}
        >
          <polygon className="m28__faixa" points={[...upper, ...lower.reverse()].join(' ')} />
          <polygon
            className="m28__chao"
            points={`${X0},${GROUND + 30} ${ground.join(' ')} ${X1},${GROUND + 30}`}
          />
          <line x1={X0} x2={X0} y1={y(0)} y2={y(l.h1)} className="m28__raia m28__raia--b" />
          <line x1={X1} x2={X1} y1={y(0)} y2={y(l.h2)} className="m28__raia m28__raia--b" />
          <line
            x1={X0}
            x2={X1}
            y1={y(l.h1)}
            y2={y(l.h2)}
            className={r.beyondHorizon ? 'm28__marca' : 'm28__curva m28__curva--c'}
          />
          <text x={4} y={12}>
            altura exagerada; faixa verde: primeira zona de Fresnel
          </text>
          <text x={X0} y={H - 8}>
            A
          </text>
          <text x={X1} y={H - 8} textAnchor="end">
            B
          </text>
        </svg>
        <div className="m28__numeros">
          <p className="m28__numero">
            <span>Perda no caminho</span>
            <strong>{formatNumber(r.pathLoss, 0)} dB</strong>
          </p>
          <p className="m28__numero">
            <span>Sinal recebido</span>
            <strong data-recebido>{formatNumber(r.received, 0)} dBm</strong>
          </p>
          <p className="m28__numero">
            <span>Sensibilidade do rádio</span>
            <strong>{formatNumber(radio.sensitivityDbm, 0)} dBm</strong>
          </p>
          <p className="m28__numero">
            <span>Folga</span>
            <strong data-folga>{formatNumber(r.margin, 0)} dB</strong>
          </p>
          <p className="m28__numero">
            <span>Horizonte de rádio</span>
            <strong>{formatNumber(r.horizon, 1)} km</strong>
          </p>
        </div>
        <div role="status" data-enlace={r.ok ? 'ok' : 'falha'}>
          {r.beyondHorizon ? (
            <p className="lw__status lw__status--danger">
              <strong>Além do horizonte.</strong> A própria Terra fica no caminho. Suba as antenas:
              o horizonte cresce com a raiz da altura.
            </p>
          ) : r.ok ? (
            <p className="lw__status lw__status--ok">
              <strong>Funciona</strong>, com {formatNumber(r.margin, 0)} dB de folga para chuva,
              gente passando e antena mal apontada.
            </p>
          ) : r.margin >= 0 ? (
            <p className="lw__status lw__status--warn">
              <strong>No limite.</strong> O sinal passa da sensibilidade por pouco: vai falhar de
              vez em quando.
            </p>
          ) : (
            <p className="lw__status lw__status--danger">
              <strong>Não chega.</strong> Falta {formatNumber(-r.margin, 0)} dB. Antenas mais altas,
              antenas com ganho ou menos coisas no caminho resolvem mais que potência.
            </p>
          )}
          {!r.beyondHorizon && r.clearance < 0 && (
            <p className="lw__note">
              A zona de Fresnel encosta no chão no meio do caminho: o sinal perde alguns decibéis.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
