/*
 * Lesson 35.3: how many stray atoms each purity leaves in a cubic
 * centimetre of silicon, next to the doping levels of a chip.
 */
import { useId, useState } from 'react';
import { DOPING, GRADES, INTRINSIC, impurities, purityText, verdict } from './pureza';
import { Numero, sci } from './ui';
import '../m00/widget.css';
import './m35.css';

const W = 480;
const H = 150;
const y = (n: number) => 20 + ((22 - Math.log10(n)) / 13) * (H - 40);

export default function PurezaDoSilicio() {
  const titleId = useId();
  const [nines, setNines] = useState(6);
  const n = impurities(nines);
  const v = verdict(nines);
  const grade = [...GRADES].reverse().find((g) => nines >= g.nines);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Pureza</p>
        <h3 className="lw__title" id={titleId}>
          Quantos noves o silício precisa
        </h3>
        <p className="lw__lead">
          Cada nove a mais divide por dez os átomos estranhos. Compare com a dopagem, os átomos que
          a fábrica põe de propósito.
        </p>
      </div>
      <div className="lw__body">
        <label className="lw__group">
          <span className="lw__legend">Pureza</span>
          <input
            type="range"
            min={2}
            max={12}
            step={1}
            value={nines}
            aria-valuetext={purityText(nines)}
            onChange={(e) => setNines(Number(e.target.value))}
          />
          <output>
            {purityText(nines)} ({nines} noves)
          </output>
        </label>
        <svg
          className="m35__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Escala de concentração: impurezas em ${sci(n)} átomos por cm³, comparadas com a dopagem do substrato, do canal e da fonte e dreno.`}
        >
          {[22, 20, 18, 16, 14, 12, 10].map((e) => (
            <g key={e}>
              <line x1={60} x2={W - 10} y1={y(10 ** e)} y2={y(10 ** e)} className="m35__grade" />
              <text x={8} y={y(10 ** e) + 4}>
                10^{e}
              </text>
            </g>
          ))}
          {DOPING.map((d, k) => (
            <g key={d.id}>
              <line
                x1={70 + k * 120}
                x2={170 + k * 120}
                y1={y(d.density)}
                y2={y(d.density)}
                stroke="#8ab4ff"
                strokeWidth={3}
              />
              <text x={70 + k * 120} y={y(d.density) - 5}>
                {d.label.split(' (')[0]}
              </text>
            </g>
          ))}
          <line x1={60} x2={W - 10} y1={y(INTRINSIC)} y2={y(INTRINSIC)} className="m35__marca" />
          <line
            x1={60}
            x2={W - 10}
            y1={y(n)}
            y2={y(n)}
            stroke={v === 'ok' ? '#48d17a' : '#ff6a4a'}
            strokeWidth={3}
          />
          <text x={W - 12} y={y(n) - 5} textAnchor="end">
            impurezas
          </text>
        </svg>
        <div className="m35__numeros">
          <Numero label="Átomos estranhos por cm³" data="impurezas">
            {sci(n)}
          </Numero>
          <Numero label="Um átomo estranho a cada">{sci(10 ** nines, 0)} átomos</Numero>
        </div>
        <div role="status" data-veredito={v}>
          {v === 'ok' ? (
            <p className="lw__status lw__status--ok">
              {grade?.label}. As impurezas ficam bem abaixo da dopagem mais leve: quem manda no
              silício é a fábrica.
            </p>
          ) : v === 'solar' ? (
            <p className="lw__status lw__status--warn">
              {grade?.label}. Serve para célula solar, mas as impurezas passam da dopagem do
              substrato de um chip: os transistores sairiam diferentes um do outro.
            </p>
          ) : (
            <p className="lw__status lw__status--danger">
              {grade?.label ?? 'Pureza muito baixa'}. Há mais átomos estranhos do que a dopagem mais
              forte de um chip: nenhum transistor funcionaria.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
