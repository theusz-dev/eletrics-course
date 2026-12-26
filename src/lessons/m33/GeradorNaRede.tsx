/*
 * Lesson 33.4: a 700 MVA hydro generator tied to a strong grid. The turbine
 * sets the active power; the field current sets the internal voltage E. The
 * phasor diagram shows the grid voltage V, the drop jX·I and E, ahead of V
 * by the load angle δ. Push past E·V/X and the machine slips a pole.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { onGrid, XS } from './gerador';
import '../m00/widget.css';
import './m33.css';

const W = 480;
const H = 230;
const BASE = 700;
const SCALE = 150;
const OX = 60;
const OY = H - 30;

export default function GeradorNaRede() {
  const titleId = useId();
  const [p, setP] = useState(0.8);
  const [e, setE] = useState(1.5);
  const r = onGrid({ p, e });
  const d = (r.delta * Math.PI) / 180;
  const ex = OX + e * Math.cos(d) * SCALE;
  const ey = OY - e * Math.sin(d) * SCALE;
  const vx = OX + SCALE;
  const state = !r.stable ? 'instavel' : r.q > 0.02 ? 'sobre' : r.q < -0.02 ? 'sub' : 'unitario';

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Gerador síncrono</p>
        <h3 className="lw__title" id={titleId}>
          A turbina empurra, o campo segura
        </h3>
        <p className="lw__lead">
          Uma unidade de 700 MVA ligada à rede. A turbina define a potência ativa; a corrente de
          campo define a tensão interna E.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__group">
            <span className="lw__legend">Potência da turbina</span>
            <input
              type="range"
              min={0}
              max={1.3}
              step={0.01}
              value={p}
              onChange={(ev) => setP(Number(ev.target.value))}
            />
            <output>{formatNumber(p * BASE, 0)} MW</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Corrente de campo</span>
            <input
              type="range"
              min={0.6}
              max={2.2}
              step={0.01}
              value={e}
              onChange={(ev) => setE(Number(ev.target.value))}
            />
            <output>E = {formatNumber(e, 2)} pu</output>
          </label>
        </div>
        <svg
          className="m33__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={
            r.stable
              ? `Diagrama de fasores: a tensão interna E está ${formatNumber(r.delta, 0)} graus à frente da tensão da rede.`
              : 'O gerador perdeu o sincronismo: não há ângulo que equilibre a potência da turbina.'
          }
        >
          <line x1={20} x2={W - 10} y1={OY} y2={OY} className="m33__grade" />
          <line
            x1={OX}
            x2={vx}
            y1={OY}
            y2={OY}
            className="m33__curva m33__curva--c"
            strokeWidth={3}
          />
          <text x={vx} y={OY + 16} textAnchor="middle">
            V (rede)
          </text>
          {r.stable ? (
            <>
              <line x1={OX} y1={OY} x2={ex} y2={ey} className="m33__curva" strokeWidth={3} />
              <line x1={vx} y1={OY} x2={ex} y2={ey} className="m33__curva m33__curva--b" />
              <text x={ex + 6} y={ey - 4}>
                E
              </text>
              <text x={(vx + ex) / 2 + 6} y={(OY + ey) / 2}>
                jX·I
              </text>
              <path
                d={`M ${OX + 40} ${OY} A 40 40 0 0 0 ${OX + 40 * Math.cos(d)} ${OY - 40 * Math.sin(d)}`}
                fill="none"
                stroke="#9aa5ad"
              />
              <text x={OX + 46} y={OY - 8}>
                δ = {formatNumber(r.delta, 0)}°
              </text>
            </>
          ) : (
            <text x={W / 2} y={H / 2} textAnchor="middle" className="m33__texto-forte">
              Perdeu o sincronismo
            </text>
          )}
        </svg>
        <div className="m33__numeros">
          <p className="m33__numero">
            <span>Ângulo de carga</span>
            <strong data-angulo>{r.stable ? `${formatNumber(r.delta, 0)}°` : 'escorregou'}</strong>
          </p>
          <p className="m33__numero">
            <span>Reativo entregue</span>
            <strong data-reativo>{r.stable ? `${formatNumber(r.q * BASE, 0)} Mvar` : '—'}</strong>
          </p>
          <p className="m33__numero">
            <span>Corrente do estator</span>
            <strong>{r.stable ? `${formatNumber(r.i * 100, 0)} %` : '—'}</strong>
          </p>
          <p className="m33__numero">
            <span>Máximo com este campo</span>
            <strong>{formatNumber((r.pMax / 1) * BASE, 0)} MW</strong>
          </p>
        </div>
        <div role="status" data-estado={state}>
          {state === 'instavel' ? (
            <p className="lw__status lw__status--danger">
              <strong>Perdeu o sincronismo.</strong> Com este campo, o gerador segura no máximo{' '}
              {formatNumber(r.pMax * BASE, 0)} MW (E·V/X). A turbina empurra mais do que isso, o
              rotor escorrega um polo atrás do outro e a proteção desliga a máquina.
            </p>
          ) : r.i > 1.05 ? (
            <p className="lw__status lw__status--warn">
              <strong>Corrente acima da nominal.</strong> O estator esquenta além do projeto. Baixe
              o campo ou a potência.
            </p>
          ) : state === 'sobre' ? (
            <p className="lw__status lw__status--ok">
              <strong>Sobre-excitado.</strong> Além dos {formatNumber(p * BASE, 0)} MW, o gerador
              entrega {formatNumber(r.q * BASE, 0)} Mvar de reativo e ajuda a sustentar a tensão da
              rede.
            </p>
          ) : state === 'sub' ? (
            <p className="lw__status lw__status--warn">
              <strong>Subexcitado.</strong> O gerador absorve {formatNumber(-r.q * BASE, 0)} Mvar da
              rede e o ângulo fica perto do limite. Útil à noite, em linhas longas e vazias, mas com
              cuidado.
            </p>
          ) : (
            <p className="lw__status lw__status--ok">
              Fator de potência 1: só potência ativa, sem reativo.
            </p>
          )}
        </div>
        <p className="lw__note">
          Reatância síncrona de {formatNumber(XS, 1)} pu, típica de um gerador hidrelétrico.
        </p>
      </div>
    </section>
  );
}
