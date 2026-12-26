/*
 * Lesson 32.7: a convolution filter sliding over a 12 × 12 image, ReLU and
 * 2 × 2 max pooling, the first layers of a network that looks at pictures.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import {
  IMAGES,
  KERNELS,
  convolve,
  maxPool,
  multiplications,
  relu,
  type ImageId,
  type KernelId,
} from './convolucao';
import '../m00/widget.css';
import './m32.css';

function Grid({
  m,
  size,
  signed,
  label,
}: {
  m: readonly (readonly number[])[];
  size: number;
  signed?: boolean;
  label: string;
}) {
  const n = m.length;
  const c = size / n;
  const max = Math.max(1, ...m.flat().map(Math.abs));
  return (
    <svg className="m32__tela" viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
      {m.map((row, r) =>
        row.map((v, k) => {
          const a = v / max;
          const fill = signed
            ? a >= 0
              ? `rgb(${Math.round(40 + 200 * a)} ${Math.round(40 + 180 * a)} 40)`
              : `rgb(40 ${Math.round(60 - 20 * a)} ${Math.round(60 - 190 * a)})`
            : `rgb(${Math.round(30 + 220 * a)} ${Math.round(30 + 220 * a)} ${Math.round(30 + 220 * a)})`;
          return (
            <rect
              key={`${r}-${k}`}
              x={k * c}
              y={r * c}
              width={c - 0.6}
              height={c - 0.6}
              fill={fill}
            />
          );
        }),
      )}
    </svg>
  );
}

export default function Convolucao() {
  const titleId = useId();
  const [img, setImg] = useState<ImageId>('pessoa');
  const [ker, setKer] = useState<KernelId>('vertical');
  const [useRelu, setRelu] = useState(true);
  const conv = convolve(IMAGES[img].pixels, KERNELS[ker].k);
  const act = useRelu ? relu(conv) : conv;
  const pooled = maxPool(act);
  const strongest = Math.max(...act.flat());
  const active = act.flat().filter((v) => v > 0).length;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Visão</p>
        <h3 className="lw__title" id={titleId}>
          Passe um filtro pela imagem
        </h3>
        <p className="lw__lead">
          O filtro de 3 × 3 desliza pela imagem e, em cada posição, soma os nove produtos. Onde o
          desenho combina com o filtro, a resposta é forte.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Imagem</span>
            <select value={img} onChange={(e) => setImg(e.target.value as ImageId)}>
              {(Object.keys(IMAGES) as ImageId[]).map((k) => (
                <option key={k} value={k}>
                  {IMAGES[k].label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Filtro</span>
            <select value={ker} onChange={(e) => setKer(e.target.value as KernelId)}>
              {(Object.keys(KERNELS) as KernelId[]).map((k) => (
                <option key={k} value={k}>
                  {KERNELS[k].label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__check">
            <input type="checkbox" checked={useRelu} onChange={(e) => setRelu(e.target.checked)} />
            ReLU (zera os negativos)
          </label>
        </div>
        <div className="m32__grades">
          <figure>
            <Grid
              m={IMAGES[img].pixels}
              size={120}
              label={`Imagem de 12 por 12 pixels: ${IMAGES[img].label}.`}
            />
            <figcaption>Imagem, 12 × 12</figcaption>
          </figure>
          <figure>
            <table className="m32__tabela" aria-label={`Filtro ${KERNELS[ker].label}`}>
              <tbody>
                {KERNELS[ker].k.map((row, r) => (
                  <tr key={r}>
                    {row.map((v, k) => (
                      <td key={k}>{v}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <figcaption>Filtro, 3 × 3</figcaption>
          </figure>
          <figure>
            <Grid
              m={act}
              size={120}
              signed
              label={`Mapa de 10 por 10 depois do filtro${useRelu ? ' e da ReLU' : ''}.`}
            />
            <figcaption>
              Mapa, 10 × 10{useRelu ? ', depois da ReLU' : ' (amarelo +, azul −)'}
            </figcaption>
          </figure>
          <figure>
            <Grid
              m={pooled}
              size={120}
              signed
              label="Mapa de 5 por 5 depois do agrupamento pelo máximo."
            />
            <figcaption>Máximo de cada 2 × 2: 5 × 5</figcaption>
          </figure>
        </div>
        <div className="m32__numeros">
          <p className="m32__numero">
            <span>Resposta mais forte</span>
            <strong data-maximo>{formatNumber(strongest, 0)}</strong>
          </p>
          <p className="m32__numero">
            <span>Posições que responderam</span>
            <strong>{active} de 100</strong>
          </p>
          <p className="m32__numero">
            <span>Multiplicações</span>
            <strong>{formatNumber(multiplications(12), 0)}</strong>
          </p>
        </div>
        <p className="lw__note">
          Numa foto de 96 × 96, um filtro só faz {formatNumber(multiplications(96), 0)}{' '}
          multiplicações. Uma rede pequena de visão usa dezenas de filtros por camada e passa de 7
          milhões.
        </p>
      </div>
    </section>
  );
}
