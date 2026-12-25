/*
 * Lesson 34.1: a magnifier on one pixel. Three sliders set the light of the
 * red, green and blue subpixels; next to the magnified pixel, the colour the
 * eye sees from afar. Below, the density of real screens and the distance
 * at which the pixels disappear.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { blendDistance, findScreen, mix, pitchMm, ppi, SCREENS, subpixels } from './pixels';
import '../m00/widget.css';
import './m34.css';

const CHANNELS = [
  { key: 0, label: 'Vermelho', color: '#ff3b30' },
  { key: 1, label: 'Verde', color: '#34c759' },
  { key: 2, label: 'Azul', color: '#2f6bff' },
] as const;

const PRESETS: { label: string; rgb: [number, number, number] }[] = [
  { label: 'Branco', rgb: [1, 1, 1] },
  { label: 'Amarelo', rgb: [1, 1, 0] },
  { label: 'Ciano', rgb: [0, 1, 1] },
  { label: 'Magenta', rgb: [1, 0, 1] },
  { label: 'Laranja', rgb: [1, 0.3, 0] },
];

export default function LupaDePixels() {
  const titleId = useId();
  const [rgb, setRgb] = useState<[number, number, number]>([1, 1, 0]);
  const [screenId, setScreenId] = useState('celular');
  const screen = findScreen(screenId);
  const set = (k: number, v: number) => {
    const next = [...rgb] as [number, number, number];
    next[k] = v;
    setRgb(next);
  };
  const W = 300;
  const H = 150;
  const bar = 26;
  const name =
    PRESETS.find((p) => p.rgb.every((v, i) => Math.abs(v - rgb[i]!) < 0.01))?.label.toLowerCase() ??
    'uma mistura';

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Pixel e cor</p>
        <h3 className="lw__title" id={titleId}>
          Três luzes, uma cor
        </h3>
        <p className="lw__lead">
          Cada pixel tem três subpixels: vermelho, verde e azul. Regule a luz de cada um e compare o
          pixel ampliado com a cor que o olho vê de longe.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__choices">
          {PRESETS.map((p) => (
            <button key={p.label} type="button" className="lw__btn" onClick={() => setRgb(p.rgb)}>
              {p.label}
            </button>
          ))}
        </div>
        <div className="lw__controls lw__controls--cols">
          {CHANNELS.map((c) => (
            <label key={c.key} className="lw__group">
              <span className="lw__legend">{c.label}</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={rgb[c.key]}
                onChange={(e) => set(c.key, Number(e.target.value))}
              />
              <output>{formatNumber(rgb[c.key] * 100, 0)} %</output>
            </label>
          ))}
        </div>
        <div className="m34__amostra">
          <svg
            className="m34__tela"
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label={`Pixel ampliado: vermelho a ${formatNumber(rgb[0] * 100, 0)} %, verde a ${formatNumber(rgb[1] * 100, 0)} % e azul a ${formatNumber(rgb[2] * 100, 0)} %.`}
          >
            {CHANNELS.map((c, i) => (
              <g key={c.key}>
                <rect
                  x={60 + i * (bar + 40)}
                  y={20}
                  width={bar + 20}
                  height={H - 40}
                  rx={4}
                  fill="#15191c"
                />
                <rect
                  x={60 + i * (bar + 40)}
                  y={20}
                  width={bar + 20}
                  height={H - 40}
                  rx={4}
                  fill={c.color}
                  opacity={0.08 + 0.92 * rgb[c.key]}
                />
              </g>
            ))}
          </svg>
          <div className="lw__group">
            <div className="m34__cor" style={{ background: mix(...rgb) }} aria-hidden="true" />
            <p className="lw__note">De longe, o olho soma as três luzes: {name}.</p>
          </div>
        </div>
        <label className="lw__field">
          <span className="lw__legend">Tela</span>
          <select value={screenId} onChange={(e) => setScreenId(e.target.value)}>
            {SCREENS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <div className="m34__numeros">
          <p className="m34__numero">
            <span>Densidade</span>
            <strong data-ppi>{formatNumber(ppi(screen), 0)} ppi</strong>
          </p>
          <p className="m34__numero">
            <span>Distância entre pixels</span>
            <strong>{formatNumber(pitchMm(screen), 3)} mm</strong>
          </p>
          <p className="m34__numero">
            <span>Subpixels na tela</span>
            <strong>{formatNumber(subpixels(screen) / 1e6, 1)} milhões</strong>
          </p>
          <p className="m34__numero">
            <span>Os pixels somem a partir de</span>
            <strong data-distancia>
              {blendDistance(screen) < 1
                ? `${formatNumber(blendDistance(screen) * 100, 0)} cm`
                : `${formatNumber(blendDistance(screen), 1)} m`}
            </strong>
          </p>
        </div>
      </div>
    </section>
  );
}
