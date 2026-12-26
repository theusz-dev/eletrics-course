/*
 * Lesson 33.5: put a generator on the grid. Adjust its speed (frequency) and
 * its voltage; the synchroscope pointer turns at the difference of the
 * frequencies and the dark lamp across the open breaker glows with the
 * voltage between the two sides. Close the breaker at the right moment.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { formatNumber } from '../m00/formato';
import {
  breakerVoltage,
  closingCurrent,
  closingVerdict,
  wrapAngle,
  type SyncVerdict,
} from './gerador';
import '../m00/widget.css';
import './m33.css';

const SIZE = 200;
const C = SIZE / 2;

interface Closing {
  verdict: SyncVerdict;
  angle: number;
  current: number;
  slip: number;
  vg: number;
}

export default function Sincronoscopio() {
  const titleId = useId();
  const [fg, setFg] = useState(60.25);
  const [vg, setVg] = useState(0.95);
  const [angle, setAngle] = useState(150);
  const [closed, setClosed] = useState<Closing | null>(null);
  const slip = fg - 60;
  const slipRef = useRef(slip);
  useEffect(() => {
    slipRef.current = slip;
  }, [slip]);
  const online = closed?.verdict === 'ok';

  useEffect(() => {
    if (online) return;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      setAngle((a) => wrapAngle(a + 360 * slipRef.current * dt));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [online]);

  const shown = online ? 0 : angle;
  const lamp = online ? 0 : Math.min(breakerVoltage(vg, angle) / 2, 1);
  const rad = (shown * Math.PI) / 180;

  const close = () =>
    setClosed({
      verdict: closingVerdict({ vg, angle, slip }),
      angle,
      current: closingCurrent(vg, angle),
      slip,
      vg,
    });

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Sincronização</p>
        <h3 className="lw__title" id={titleId}>
          Feche o disjuntor na hora certa
        </h3>
        <p className="lw__lead">
          Ajuste a velocidade e a tensão do gerador. O ponteiro gira na diferença das frequências; a
          lâmpada sobre o disjuntor aberto apaga quando os dois lados estão iguais.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__group">
            <span className="lw__legend">Frequência do gerador</span>
            <input
              type="range"
              min={59}
              max={61}
              step={0.01}
              value={fg}
              disabled={online}
              onChange={(e) => setFg(Number(e.target.value))}
            />
            <output data-frequencia>{formatNumber(fg, 2)} Hz</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Tensão do gerador</span>
            <input
              type="range"
              min={0.85}
              max={1.15}
              step={0.01}
              value={vg}
              disabled={online}
              onChange={(e) => setVg(Number(e.target.value))}
            />
            <output>{formatNumber(vg * 100, 0)} % da rede</output>
          </label>
        </div>
        <div className="m33__linha">
          <svg
            className="m33__tela"
            style={{ width: SIZE, maxWidth: '50%' }}
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            role="img"
            aria-label={`Sincronoscópio: o gerador está ${formatNumber(Math.abs(shown), 0)} graus ${shown >= 0 ? 'à frente' : 'atrás'} da rede, ${slip > 0 ? 'rápido' : slip < 0 ? 'lento' : 'na mesma frequência'}.`}
          >
            <circle cx={C} cy={C} r={C - 20} fill="none" stroke="#2a3034" strokeWidth={2} />
            <path
              d={`M ${C + (C - 20) * Math.sin((-10 * Math.PI) / 180)} ${C - (C - 20) * Math.cos((-10 * Math.PI) / 180)} A ${C - 20} ${C - 20} 0 0 1 ${C + (C - 20) * Math.sin((10 * Math.PI) / 180)} ${C - (C - 20) * Math.cos((10 * Math.PI) / 180)}`}
              fill="none"
              stroke="#48d17a"
              strokeWidth={8}
            />
            <text x={C} y={13} textAnchor="middle">
              em fase
            </text>
            <text x={C} y={SIZE - 4} textAnchor="middle">
              gerador rápido: ↻
            </text>
            <line
              x1={C}
              y1={C}
              x2={C + (C - 28) * Math.sin(rad)}
              y2={C - (C - 28) * Math.cos(rad)}
              stroke="#ffb84a"
              strokeWidth={4}
              strokeLinecap="round"
            />
            <circle cx={C} cy={C} r={6} fill="#ffb84a" />
          </svg>
          <p className="m33__numero">
            <span>Lâmpada sobre o disjuntor</span>
            <span
              className="m33__lampada"
              aria-hidden
              style={{ background: `rgb(255 214 120 / ${lamp.toFixed(2)})` }}
            />
            <strong>{formatNumber(online ? 0 : breakerVoltage(vg, angle) * 100, 0)} %</strong>
          </p>
        </div>
        <div className="m33__linha">
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            disabled={online}
            onClick={close}
          >
            Fechar o disjuntor
          </button>
          {closed && (
            <button type="button" className="lw__btn" onClick={() => setClosed(null)}>
              {online ? 'Tirar da rede e tentar de novo' : 'Tentar de novo'}
            </button>
          )}
        </div>
        <div role="status" data-resultado={closed?.verdict ?? ''}>
          {closed?.verdict === 'ok' && (
            <p className="lw__status lw__status--ok">
              <strong>Sincronizado.</strong> Fechou com {formatNumber(Math.abs(closed.angle), 0)}°
              de diferença e {formatNumber(Math.abs(closed.slip), 2)} Hz de escorregamento: a
              corrente mal mexeu e o gerador agora gira preso à rede, a 60 Hz.
            </p>
          )}
          {closed?.verdict === 'tranco' && (
            <p className="lw__status lw__status--warn">
              <strong>Tranco.</strong> Fechou fora dos limites (
              {formatNumber(Math.abs(closed.angle), 0)}°, {formatNumber(Math.abs(closed.slip), 2)}{' '}
              Hz, {formatNumber(closed.vg * 100, 0)} %). A corrente pulou para{' '}
              {formatNumber(closed.current, 1)} vez a nominal e o eixo levou um solavanco. O relé de
              verificação de sincronismo não teria deixado fechar.
            </p>
          )}
          {closed?.verdict === 'desastre' && (
            <p className="lw__status lw__status--danger">
              <strong>Fora de fase.</strong> Fechou com {formatNumber(Math.abs(closed.angle), 0)}°
              de diferença: a corrente saltou para {formatNumber(closed.current, 1)} vezes a nominal
              e a rede puxou o rotor de uma vez para a posição certa. Um tranco desses pode torcer o
              eixo e soltar bobinas. A proteção abriu o disjuntor.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
