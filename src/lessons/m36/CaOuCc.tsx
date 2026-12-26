/*
 * Lesson 36.6: AC or DC for a long link. The cost of each option against the
 * length, the losses, and what happens when the two ends run at different
 * frequencies, as at Itaipu.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { acCost, breakEven, dcCost, linkLoss } from './linha';
import '../m00/widget.css';
import './m36.css';

const W = 640;
const H = 200;
const KM_MAX = 2500;
const COST_MAX = 30;
const px = (km: number) => 46 + (km / KM_MAX) * (W - 66);
const py = (c: number) => 16 + ((COST_MAX - c) / COST_MAX) * (H - 46);

const curve = (fn: (km: number) => number) =>
  Array.from({ length: 126 }, (_, k) => {
    const km = (k / 125) * KM_MAX;
    return `${k ? 'L' : 'M'}${px(km)},${py(fn(km))}`;
  }).join(' ');

export default function CaOuCc() {
  const titleId = useId();
  const [km, setKm] = useState(300);
  const [freq, setFreq] = useState(false);
  const ac = acCost(km);
  const dc = dcCost(km);
  const be = breakEven();
  const choice = freq ? 'cc' : dc < ac ? 'cc' : 'ca';

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Corrente alternada ou contínua</p>
        <h3 className="lw__title" id={titleId}>
          Quando vale a pena converter para contínua
        </h3>
        <p className="lw__lead">
          Custo de uma ligação aérea de grande potência, em unidades relativas (1 = 100 km de linha
          de corrente alternada). A contínua começa cara, por causa das duas estações conversoras, e
          sobe devagar.
        </p>
      </div>
      <div className="lw__body">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="m36__tela"
          role="img"
          aria-label={`Custo em ${formatNumber(km, 0)} km: corrente alternada ${formatNumber(ac, 1)}, corrente contínua ${formatNumber(dc, 1)}. As curvas se cruzam perto de ${formatNumber(be, 0)} km.`}
        >
          {[0, 10, 20, 30].map((c) => (
            <g key={c}>
              <line x1={px(0)} x2={px(KM_MAX)} y1={py(c)} y2={py(c)} className="m36__grade" />
              <text x={px(0) - 6} y={py(c) + 4} textAnchor="end">
                {c}
              </text>
            </g>
          ))}
          {[0, 500, 1000, 1500, 2000, 2500].map((k) => (
            <text key={k} x={px(k)} y={H - 10} textAnchor="middle">
              {formatNumber(k, 0)} km
            </text>
          ))}
          <path d={curve(acCost)} className="m36__curva m36__curva--b" />
          <path d={curve(dcCost)} className="m36__curva m36__curva--c" />
          <line x1={px(km)} x2={px(km)} y1={12} y2={H - 26} className="m36__marca" />
          <text x={px(2200)} y={py(acCost(2200)) - 8} textAnchor="middle">
            alternada
          </text>
          <text x={px(2200)} y={py(dcCost(2200)) + 16} textAnchor="middle">
            contínua
          </text>
        </svg>
        <div className="lw__controls">
          <label className="lw__group">
            <span className="lw__legend">Distância</span>
            <input
              type="range"
              min={50}
              max={KM_MAX}
              step={50}
              value={km}
              onChange={(e) => setKm(Number(e.target.value))}
            />
            <output>{formatNumber(km, 0)} km</output>
          </label>
          <label className="lw__check">
            <input type="checkbox" checked={freq} onChange={(e) => setFreq(e.target.checked)} />
            As duas pontas têm frequências diferentes (50 Hz e 60 Hz)
          </label>
        </div>
        <div className="m36__numeros">
          <p className="m36__numero">
            <span>Custo em alternada</span>
            <strong>{freq ? 'não liga' : formatNumber(ac, 1)}</strong>
          </p>
          <p className="m36__numero">
            <span>Custo em contínua</span>
            <strong>{formatNumber(dc, 1)}</strong>
          </p>
          <p className="m36__numero">
            <span>Perda em alternada</span>
            <strong>{formatNumber(linkLoss('ac', km) * 100, 1)} %</strong>
          </p>
          <p className="m36__numero">
            <span>Perda em contínua</span>
            <strong>{formatNumber(linkLoss('dc', km) * 100, 1)} %</strong>
          </p>
        </div>
        <div role="status" data-escolha={choice}>
          <p className="lw__status lw__status--ok">
            {freq
              ? 'Só a contínua serve: duas redes de frequências diferentes não podem ser ligadas em alternada, porque nunca ficariam no mesmo passo. A conversora retifica de um lado e inverte do outro, na frequência certa.'
              : choice === 'cc'
                ? `Contínua: acima de uns ${formatNumber(be, 0)} km, a economia na linha paga as estações conversoras.`
                : `Alternada: abaixo de uns ${formatNumber(be, 0)} km, as estações conversoras custam mais do que a contínua economiza na linha.`}
          </p>
        </div>
        <p className="lw__note">
          Curvas típicas das comparações publicadas; o ponto de equilíbrio real depende do projeto e
          fica, em linhas aéreas, entre 600 e 800 km. As perdas da contínua incluem as duas
          conversoras.
        </p>
      </div>
    </section>
  );
}
