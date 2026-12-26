/*
 * Lesson 30.7: launch a ray into a fiber and bend the fiber. The core is
 * drawn thousands of times thicker than it is; the physics is the same.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { ACCEPTANCE, CRITICAL, LEAD, lossDb, TAIL, trace, transmission } from './fibra';
import '../m00/widget.css';
import './m30.css';

const DEG = Math.PI / 180;

export default function RaioNaFibra() {
  const titleId = useId();
  const [angle, setAngle] = useState(8);
  const [bend, setBend] = useState(200);
  const t = trace(angle * DEG, bend);
  const share = transmission(bend);
  const db = lossDb(bend);
  // Outline of the core: straight, quarter circle, straight.
  const pad = 4;
  const w = LEAD + bend + 1 + pad * 2;
  const h = bend + TAIL + 1 + pad * 2;
  const core = `M 0 -1 L ${LEAD} -1 A ${bend + 1} ${bend + 1} 0 0 1 ${LEAD + bend + 1} ${bend} L ${LEAD + bend + 1} ${bend + TAIL} L ${LEAD + bend - 1} ${bend + TAIL} L ${LEAD + bend - 1} ${bend} A ${bend - 1} ${bend - 1} 0 0 0 ${LEAD} 1 L 0 1 Z`;
  const status = t.arrived
    ? 'O raio chegou ao fim da fibra.'
    : t.early
      ? 'O raio entrou inclinado demais e escapou logo no começo, antes da curva.'
      : 'O raio escapou na curva.';

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Fibra óptica</p>
        <h3 className="lw__title" id={titleId}>
          Faça a luz fazer a curva
        </h3>
        <p className="lw__lead">
          Núcleo com índice 1,48 e casca com 1,46. O desenho mostra o núcleo milhares de vezes mais
          grosso; o raio da curva é medido em meias-larguras do núcleo.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__group">
            <span className="lw__legend">Ângulo de entrada da luz, no ar</span>
            <input
              type="range"
              min={0}
              max={20}
              step={0.5}
              value={angle}
              onChange={(e) => setAngle(Number(e.target.value))}
            />
            <output>{formatNumber(angle, 1)}°</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Raio da curva</span>
            <input
              type="range"
              min={5}
              max={300}
              step={5}
              value={bend}
              onChange={(e) => setBend(Number(e.target.value))}
            />
            <output>{formatNumber(bend, 0)} meias-larguras do núcleo</output>
          </label>
        </div>
        <svg
          className="m30__grafico"
          viewBox={`${-pad} ${-pad - 1} ${w} ${h}`}
          role="img"
          aria-label={`Fibra que faz uma curva de 90 graus. ${status}`}
          style={{ maxHeight: '22rem' }}
        >
          <path className="m30__nucleo" d={core} vectorEffect="non-scaling-stroke" />
          <polyline
            className="m30__raio"
            points={t.points.map((p) => `${p[0]},${p[1]}`).join(' ')}
            vectorEffect="non-scaling-stroke"
          />
          {t.escape && (
            <circle
              className="m30__fuga"
              cx={t.escape[0]}
              cy={t.escape[1]}
              r={Math.max(1.2, w / 60)}
            />
          )}
        </svg>
        <p className="lw__note">
          Ângulo crítico na parede: {formatNumber(CRITICAL / DEG, 1)}° da normal. Maior ângulo de
          entrada guiado: {formatNumber(ACCEPTANCE / DEG, 1)}°.
        </p>
        <div role="status">
          <p
            className={`lw__status ${t.arrived ? 'lw__status--ok' : 'lw__status--danger'}`}
            data-raio={t.arrived ? 'chegou' : 'escapou'}
          >
            {status}
          </p>
          <p className="lw__note">
            De um leque de raios dentro do cone de aceitação, chegam{' '}
            <strong data-chegam>{formatNumber(share * 100, 0)}%</strong>
            {Number.isFinite(db)
              ? `: perda de ${formatNumber(db, 1)} dB na curva.`
              : ': nada passa.'}
          </p>
        </div>
      </div>
    </section>
  );
}
