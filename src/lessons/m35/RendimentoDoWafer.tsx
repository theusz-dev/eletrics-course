/*
 * Lesson 35.9: a wafer map. Choose the die size and the defect density;
 * defects land at random and every die they hit is lost. Compare with the
 * Poisson estimate and see the cost of each good chip.
 */
import { useId, useMemo, useState } from 'react';
import { formatMoney, formatNumber } from '../m00/formato';
import { EDGE, costPerGoodDie, poissonYield, waferMap } from './rendimento';
import { Numero, Select } from './ui';
import '../m00/widget.css';
import './m35.css';

const S = 300;
const DIAMETER = 300;
const k = (S - 10) / DIAMETER;

const COSTS = [
  { value: 3000, label: 'Processo maduro (~US$ 3.000 o wafer)' },
  { value: 20000, label: 'Processo de ponta (~US$ 20.000 o wafer)' },
];

/** Dollar in the pt-BR format: "US$ 34,50". */
const usd = (v: number) => formatMoney(v).replace('R$', 'US$');

export default function RendimentoDoWafer() {
  const titleId = useId();
  const [side, setSide] = useState(10);
  const [density, setDensity] = useState(0.1);
  const [cost, setCost] = useState(20000);
  const [seed, setSeed] = useState(11);
  const map = useMemo(() => waferMap(DIAMETER, side, density, seed), [side, density, seed]);
  const theory = poissonYield(density, side * side);
  const px = (v: number) => S / 2 + v * k;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Rendimento</p>
        <h3 className="lw__title" id={titleId}>
          Quantos chips bons saem de um wafer
        </h3>
        <p className="lw__lead">
          Cada ponto laranja é uma partícula ou um defeito. Chip azul funciona; chip vermelho-escuro
          foi atingido e vai para o lixo.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__group">
            <span className="lw__legend">Lado do chip</span>
            <input
              type="range"
              min={4}
              max={26}
              step={1}
              value={side}
              onChange={(e) => setSide(Number(e.target.value))}
            />
            <output>
              {side} mm ({side * side} mm²)
            </output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Defeitos por cm²</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={density}
              onChange={(e) => setDensity(Number(e.target.value))}
            />
            <output>{formatNumber(density, 2)}</output>
          </label>
          <Select label="Custo do wafer" value={cost} options={COSTS} onChange={setCost} />
        </div>
        <svg
          className="m35__tela"
          viewBox={`0 0 ${S} ${S}`}
          style={{ maxWidth: '22rem', marginInline: 'auto' }}
          role="img"
          aria-label={`Wafer de 300 mm com ${map.dies.length} chips de ${side} mm; ${map.good} bons e ${map.dies.length - map.good} perdidos por ${map.defects.length} defeitos.`}
        >
          <circle cx={S / 2} cy={S / 2} r={(DIAMETER / 2) * k} fill="#5b5f66" />
          <circle
            cx={S / 2}
            cy={S / 2}
            r={(DIAMETER / 2 - EDGE) * k}
            fill="none"
            stroke="#2a3034"
          />
          {map.dies.map((d) => (
            <rect
              key={`${d.x},${d.y}`}
              x={px(d.x) + 0.3}
              y={px(-d.y - side) + 0.3}
              width={side * k - 0.6}
              height={side * k - 0.6}
              fill={d.good ? '#3f7fa8' : '#4a2a2a'}
            />
          ))}
          {map.defects.map(([x, y], i) => (
            <circle key={i} cx={px(x)} cy={px(-y)} r={1.6} fill="#ff6a4a" />
          ))}
        </svg>
        <div className="m35__passos">
          <button type="button" className="lw__btn" onClick={() => setSeed(seed + 1)}>
            Outro wafer
          </button>
        </div>
        <div className="m35__numeros">
          <Numero label="Chips inteiros no wafer" data="total">
            {map.dies.length}
          </Numero>
          <Numero label="Chips bons" data="bons">
            {map.good}
          </Numero>
          <Numero label="Rendimento neste wafer">{formatNumber(map.yield * 100, 0)} %</Numero>
          <Numero label="Estimativa de Poisson">{formatNumber(theory * 100, 0)} %</Numero>
          <Numero label="Custo de cada chip bom">
            {map.good ? usd(costPerGoodDie(cost, map.good)) : '—'}
          </Numero>
        </div>
        <div role="status">
          {map.yield < 0.5 ? (
            <p className="lw__status lw__status--danger">
              Mais da metade vai para o lixo. Chips grandes assim só compensam num processo muito
              limpo, ou divididos em pedaços menores.
            </p>
          ) : map.yield < 0.8 ? (
            <p className="lw__status lw__status--warn">
              Rendimento razoável, mas cada chip perdido encarece os bons.
            </p>
          ) : (
            <p className="lw__status lw__status--ok">
              Rendimento alto: quase todo o wafer vira chip vendável.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
