/*
 * Lesson 36.5: a 138 kV span of 400 m on a hot afternoon. More current and
 * more heat stretch the cable, the sag grows and the cable comes down
 * towards the tree that grew under the line.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { AMPACITY, ATTACH, FLASH_GAP, heightAt, SAFE_GAP, span, SPAN } from './flecha';
import '../m00/widget.css';
import './m36.css';

const W = 640;
const H = 220;
const GROUND = H - 24;
const SCALE = (GROUND - 30) / 30; // px per m of height
const px = (x: number) => 40 + x * (W - 80);
const py = (h: number) => GROUND - h * SCALE;

const STATUS = {
  folga: { cls: 'lw__status--ok', text: 'Cabo bem acima da árvore: folga de sobra.' },
  pouca: {
    cls: 'lw__status--warn',
    text: `Menos de ${formatNumber(SAFE_GAP, 0)} m entre o cabo e a árvore: abaixo da folga de projeto. A transmissora precisa podar a faixa da linha.`,
  },
  arco: {
    cls: 'lw__status--danger',
    text: 'Arco! A tensão salta do cabo para a árvore, a proteção desliga a linha e o fogo pode começar ali.',
  },
} as const;

export default function FlechaDoVao() {
  const titleId = useId();
  const [ambient, setAmbient] = useState(25);
  const [current, setCurrent] = useState(300);
  const [tree, setTree] = useState(10);
  const r = span(ambient, current, tree);
  const s = STATUS[r.status];
  const N = 60;
  const cable = Array.from({ length: N + 1 }, (_, k) => {
    const x = k / N;
    return `${k ? 'L' : 'M'}${px(x)},${py(heightAt(x, r.sag))}`;
  }).join(' ');
  const hot = Math.min(1, Math.max(0, (r.temperature - 25) / 70));

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">O vão entre duas torres</p>
        <h3 className="lw__title" id={titleId}>
          O cabo que esquenta e desce
        </h3>
        <p className="lw__lead">
          Vão de {formatNumber(SPAN, 0)} m de uma linha de 138 kV, com o cabo preso a{' '}
          {formatNumber(ATTACH, 0)} m de altura. No meio do vão cresceu uma árvore.
        </p>
      </div>
      <div className="lw__body">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="m36__tela"
          role="img"
          aria-label={`Cabo a ${formatNumber(r.temperature, 0)} °C, flecha de ${formatNumber(r.sag, 1)} m. O ponto mais baixo fica a ${formatNumber(r.lowest, 1)} m do chão e a ${formatNumber(r.gap, 1)} m da árvore.`}
        >
          <rect x={0} y={GROUND} width={W} height={H - GROUND} className="m36__solo" />
          {[0, 1].map((k) => {
            const x = px(k);
            return (
              <path
                key={k}
                d={`M${x - 14},${GROUND} L${x},${py(ATTACH + 4)} L${x + 14},${GROUND} M${x - 22},${py(ATTACH)} L${x + 22},${py(ATTACH)}`}
                className="m36__torre"
              />
            );
          })}
          {/* Tree */}
          <rect
            x={px(0.5) - 4}
            y={py(tree * 0.35)}
            width={8}
            height={tree * 0.35 * SCALE}
            fill="#5a4330"
          />
          <ellipse
            cx={px(0.5)}
            cy={py(tree * 0.68)}
            rx={34}
            ry={tree * 0.32 * SCALE}
            className="m36__arvore"
          />
          <path
            d={cable}
            fill="none"
            stroke={`hsl(${40 - 40 * hot} 90% ${60 - 10 * hot}%)`}
            strokeWidth={2.5}
          />
          <line x1={px(0.5)} x2={px(0.5)} y1={py(r.lowest)} y2={py(tree)} className="m36__marca" />
          <text x={px(0.5) + 40} y={(py(r.lowest) + py(tree)) / 2 + 4}>
            {formatNumber(r.gap, 1)} m
          </text>
          {r.status === 'arco' && (
            <path
              d={`M${px(0.5)},${py(r.lowest)} l-6,8 l10,4 l-8,10`}
              stroke="#fff6a0"
              strokeWidth={2}
              fill="none"
            />
          )}
          <text x={px(0)} y={18}>
            Flecha: {formatNumber(r.sag, 2)} m
          </text>
        </svg>
        <div className="lw__controls lw__controls--cols">
          <label className="lw__group">
            <span className="lw__legend">Temperatura do ar</span>
            <input
              type="range"
              min={5}
              max={40}
              step={1}
              value={ambient}
              onChange={(e) => setAmbient(Number(e.target.value))}
            />
            <output>{ambient} °C</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Corrente na linha</span>
            <input
              type="range"
              min={0}
              max={1000}
              step={10}
              value={current}
              onChange={(e) => setCurrent(Number(e.target.value))}
            />
            <output>
              {formatNumber(current, 0)} A ({formatNumber((current / AMPACITY) * 100, 0)} % do
              limite)
            </output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Altura da árvore</span>
            <input
              type="range"
              min={2}
              max={18}
              step={0.5}
              value={tree}
              onChange={(e) => setTree(Number(e.target.value))}
            />
            <output>{formatNumber(tree, 1)} m</output>
          </label>
        </div>
        <div className="m36__numeros">
          <p className="m36__numero">
            <span>Temperatura do cabo</span>
            <strong>{formatNumber(r.temperature, 0)} °C</strong>
          </p>
          <p className="m36__numero">
            <span>Flecha</span>
            <strong>{formatNumber(r.sag, 2)} m</strong>
          </p>
          <p className="m36__numero">
            <span>Ponto mais baixo</span>
            <strong>{formatNumber(r.lowest, 2)} m</strong>
          </p>
          <p className="m36__numero">
            <span>Folga até a árvore</span>
            <strong data-folga={r.status}>{formatNumber(r.gap, 2)} m</strong>
          </p>
        </div>
        <div role="status">
          <p className={`lw__status ${s.cls}`}>{s.text}</p>
        </div>
        <p className="lw__note">
          Valores típicos. O arco aparece com menos de {formatNumber(FLASH_GAP, 1)} m; a folga real
          de cada linha vem do projeto dela.
        </p>
      </div>
    </section>
  );
}
