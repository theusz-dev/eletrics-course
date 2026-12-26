/*
 * Lesson 35.5: ion implantation. Choose the ion, the energy and the dose;
 * see the depth profile on a log scale, the peak, the junction depth and
 * how long a 1 mA beam takes to dope a whole 300 mm wafer.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import {
  IONS,
  concentration,
  findIon,
  implantTime,
  junctionDepth,
  peak,
  range,
} from './implantacao';
import { Numero, Select, sci } from './ui';
import '../m00/widget.css';
import './m35.css';

const W = 480;
const H = 190;
const DEPTH = 600; // nm
const LOG_MIN = 14;
const LOG_MAX = 22;
const px = (nm: number) => 50 + (nm / DEPTH) * (W - 60);
const py = (n: number) =>
  20 +
  ((LOG_MAX - Math.min(Math.max(Math.log10(Math.max(n, 1)), LOG_MIN), LOG_MAX)) /
    (LOG_MAX - LOG_MIN)) *
    (H - 50);

const BACKGROUNDS = [
  { value: 1e15, label: 'Substrato levemente dopado (10¹⁵ por cm³)' },
  { value: 1e17, label: 'Poço ou canal (10¹⁷ por cm³)' },
];

export default function Implantacao() {
  const titleId = useId();
  const [ionId, setIonId] = useState('arsenio');
  const [logE, setLogE] = useState(Math.log10(30));
  const [logDose, setLogDose] = useState(Math.log10(5e15));
  const [bg, setBg] = useState(1e17);
  const ion = findIon(ionId);
  const kev = Math.round(10 ** logE);
  const dose = Number((10 ** logDose).toPrecision(2));
  const { rp, drp } = range(ion, kev);
  const top = peak(ion, kev, dose);
  const xj = junctionDepth(ion, kev, dose, bg);

  const pts: string[] = [];
  for (let k = 0; k <= 200; k++) {
    const nm = (k / 200) * DEPTH;
    pts.push(`${px(nm).toFixed(1)},${py(concentration(ion, kev, dose, nm)).toFixed(1)}`);
  }

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Implantação iônica</p>
        <h3 className="lw__title" id={titleId}>
          Atire átomos no silício
        </h3>
        <p className="lw__lead">
          A energia decide até onde os íons chegam; a dose, quantos ficam. A junção fica onde a
          dopagem nova empata com a que já existia.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <Select
            label="Íon"
            value={ionId}
            options={IONS.map((i) => ({ value: i.id, label: i.label }))}
            onChange={setIonId}
          />
          <Select label="Silício de fundo" value={bg} options={BACKGROUNDS} onChange={setBg} />
          <label className="lw__group">
            <span className="lw__legend">Energia</span>
            <input
              type="range"
              min={1}
              max={Math.log10(200)}
              step={0.01}
              value={logE}
              aria-valuetext={`${kev} keV`}
              onChange={(e) => setLogE(Number(e.target.value))}
            />
            <output>{kev} keV</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Dose</span>
            <input
              type="range"
              min={11}
              max={16}
              step={0.05}
              value={logDose}
              aria-valuetext={`${sci(dose)} íons por centímetro quadrado`}
              onChange={(e) => setLogDose(Number(e.target.value))}
            />
            <output>{sci(dose)} íons/cm²</output>
          </label>
        </div>
        <svg
          className="m35__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Perfil de ${ion.label.split(' (')[0]} no silício: pico de ${sci(top)} por cm³ a ${formatNumber(rp, 0)} nm de profundidade.${xj ? ` Junção a ${formatNumber(xj, 0)} nm.` : ''}`}
        >
          {[14, 16, 18, 20, 22].map((e) => (
            <g key={e}>
              <line x1={50} x2={W - 10} y1={py(10 ** e)} y2={py(10 ** e)} className="m35__grade" />
              <text x={6} y={py(10 ** e) + 4}>
                10^{e}
              </text>
            </g>
          ))}
          {[0, 200, 400, 600].map((nm) => (
            <text key={nm} x={px(nm)} y={H - 10} textAnchor="middle">
              {nm} nm
            </text>
          ))}
          <line x1={50} x2={W - 10} y1={py(bg)} y2={py(bg)} stroke="#8ab4ff" strokeWidth={1.5} />
          <polyline className="m35__curva" points={pts.join(' ')} />
          {xj !== null && xj < DEPTH && (
            <line x1={px(xj)} x2={px(xj)} y1={20} y2={H - 30} className="m35__marca" />
          )}
        </svg>
        <div className="m35__numeros">
          <Numero label="Profundidade do pico">{formatNumber(rp, 0)} nm</Numero>
          <Numero label="Espalhamento (±)">{formatNumber(drp, 0)} nm</Numero>
          <Numero label="Pico (átomos por cm³)">{sci(top)}</Numero>
          <Numero label="Profundidade da junção" data="juncao">
            {xj === null ? 'sem junção' : `${formatNumber(xj, 0)} nm`}
          </Numero>
          <Numero label="Tempo num wafer de 300 mm, feixe de 1 mA">
            {(() => {
              const t = implantTime(dose, 1e-3);
              return t < 1
                ? 'menos de 1 s'
                : t < 120
                  ? `${formatNumber(t, 0)} s`
                  : `${formatNumber(t / 60, 0)} min`;
            })()}
          </Numero>
        </div>
        <div role="status">
          {xj === null ? (
            <p className="lw__status lw__status--warn">
              Dose baixa demais: o pico não chega à dopagem de fundo. Isso serve para ajustar o
              limiar de um transistor, não para fazer uma junção.
            </p>
          ) : top > 1e20 ? (
            <p className="lw__status lw__status--ok">
              Dopagem forte, como a de fonte e dreno: o silício conduz quase como um metal.
            </p>
          ) : (
            <p className="lw__status lw__status--ok">
              Dopagem moderada, como a de um poço ou de uma região de canal.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
