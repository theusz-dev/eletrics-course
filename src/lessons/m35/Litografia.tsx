/*
 * Lesson 35.4: choose the light and the half-pitch of a dense line pattern;
 * see k₁, the image the lens forms on the resist and whether one exposure
 * can print it.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import {
  K1_LIMIT,
  K1_PRODUCTION,
  SOURCES,
  aerialImage,
  contrast,
  exposuresNeeded,
  findSource,
  k1For,
  resolution,
} from './litografia';
import { Numero, Select } from './ui';
import '../m00/widget.css';
import './m35.css';

const W = 480;
const H = 170;
const PERIODS = 3;

export default function Litografia() {
  const titleId = useId();
  const [sourceId, setSourceId] = useState('arfi');
  const [logHp, setLogHp] = useState(Math.log10(40));
  const hp = Math.round(10 ** logHp);
  const s = findSource(sourceId);
  const k1 = k1For(s, hp);
  const image = aerialImage(s, hp, 90);
  const c = contrast(image);
  const max = Math.max(...image, 1e-9);
  const state = k1 < K1_LIMIT ? 'impossivel' : k1 < K1_PRODUCTION ? 'limite' : 'ok';

  const pts: string[] = [];
  const total = image.length * PERIODS;
  for (let k = 0; k <= total; k++) {
    const v = image[k % image.length]! / max;
    pts.push(`${(20 + (k / total) * (W - 40)).toFixed(1)},${(100 - v * 70).toFixed(1)}`);
  }
  const lineW = (W - 40) / (PERIODS * 2);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Fotolitografia</p>
        <h3 className="lw__title" id={titleId}>
          Até onde a luz consegue desenhar
        </h3>
        <p className="lw__lead">
          Linhas e espaços iguais, como os fios de um chip. Escolha a luz da máquina e a meia
          distância entre as linhas.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <Select
            label="Luz"
            value={sourceId}
            options={SOURCES.map((o) => ({ value: o.id, label: o.label }))}
            onChange={setSourceId}
          />
          <label className="lw__group">
            <span className="lw__legend">Meia distância entre linhas</span>
            <input
              type="range"
              min={Math.log10(5)}
              max={Math.log10(400)}
              step={0.01}
              value={logHp}
              aria-valuetext={`${hp} nm`}
              onChange={(e) => setLogHp(Number(e.target.value))}
            />
            <output data-meio-passo>{hp} nm</output>
          </label>
        </div>
        <svg
          className="m35__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Imagem formada no resist para linhas de ${hp} nm com ${s.label}: contraste de ${formatNumber(c * 100, 0)} %.`}
        >
          <text x={20} y={16}>
            luz que chega ao resist
          </text>
          <line x1={20} x2={W - 20} y1={100} y2={100} className="m35__grade" />
          <polyline className="m35__curva" points={pts.join(' ')} />
          <text x={20} y={124}>
            máscara
          </text>
          <rect x={20} y={130} width={W - 40} height={14} fill="#2a3034" />
          {Array.from({ length: PERIODS }, (_, k) => (
            <rect
              key={k}
              x={20 + (k + 0.25) * 2 * lineW}
              y={130}
              width={lineW}
              height={14}
              fill="#c9a24a"
            />
          ))}
          <text x={W - 20} y={160} textAnchor="end">
            dourado: cromo, que bloqueia a luz
          </text>
        </svg>
        <div className="m35__numeros">
          <Numero label="k₁ necessário" data="k1">
            {formatNumber(k1, 2)}
          </Numero>
          <Numero label="Mínimo com k₁ = 0,3">
            {formatNumber(resolution(s, K1_PRODUCTION), 0)} nm
          </Numero>
          <Numero label="Contraste da imagem">{formatNumber(c * 100, 0)} %</Numero>
          <Numero label="Em produção desde">cerca de {s.year}</Numero>
        </div>
        <div role="status" data-litografia={state}>
          {state === 'impossivel' ? (
            <p className="lw__status lw__status--danger">
              Abaixo de k₁ = 0,25: a lente não deixa passar o desenho, e a luz chega uniforme. Só
              dividindo o padrão em pelo menos {exposuresNeeded(k1)} exposições, ou com uma luz de
              comprimento de onda menor.
            </p>
          ) : state === 'limite' ? (
            <p className="lw__status lw__status--warn">
              No limite: imprime, mas qualquer desvio de foco ou de dose estraga as linhas. Exige
              iluminação fora do eixo e máscaras com correções.
            </p>
          ) : (
            <p className="lw__status lw__status--ok">Imprime com folga numa exposição só.</p>
          )}
        </div>
      </div>
    </section>
  );
}
