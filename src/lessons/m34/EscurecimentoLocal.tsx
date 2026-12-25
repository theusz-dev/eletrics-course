/*
 * Lesson 34.5: local dimming. Choose a scene and how the backlight is split
 * into zones; the picture shows what reaches the eye (or, with the switch,
 * the backlight behind the panel), and the numbers give the contrast, the
 * halo around bright objects and the backlight power.
 */
import { useId, useMemo, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { COLS, dim, MAX_CONTRAST, ROWS, SCENES, sceneImage, ZONINGS } from './dimming';
import '../m00/widget.css';
import './m34.css';

const CELL = 5;
/** Light (0 to 1) to a grey level the screen shows, gamma-encoded and stretched for the dark. */
const grey = (v: number) => Math.round(255 * Math.pow(Math.min(v, 1), 1 / 3.2));

export default function EscurecimentoLocal() {
  const titleId = useId();
  const [scene, setScene] = useState('lua');
  const [zoning, setZoning] = useState('sem');
  const [showZones, setShowZones] = useState(false);
  const z = ZONINGS.find((x) => x.id === zoning)!;
  const image = useMemo(() => sceneImage(scene), [scene]);
  const r = useMemo(() => dim(image, z), [image, z]);
  const zw = COLS / z.cols;
  const zh = ROWS / z.rows;
  const contrastText = Number.isNaN(r.contrast)
    ? 'sem áreas escuras'
    : r.contrast >= MAX_CONTRAST
      ? 'acima de 1.000.000:1'
      : `${formatNumber(r.contrast, 0)}:1`;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Luz de fundo</p>
        <h3 className="lw__title" id={titleId}>
          Apague a luz onde a imagem é preta
        </h3>
        <p className="lw__lead">
          O cristal líquido sempre deixa vazar um pouco de luz. Dividindo a luz de fundo em zonas,
          a TV apaga as zonas escuras e o preto fica preto. Mas cada zona acesa clareia tudo o que
          está na frente dela.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Cena</span>
            <select value={scene} onChange={(e) => setScene(e.target.value)}>
              {SCENES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Luz de fundo</span>
            <select value={zoning} onChange={(e) => setZoning(e.target.value)}>
              {ZONINGS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={showZones}
              onChange={(e) => setShowZones(e.target.checked)}
            />
            Mostrar só a luz de fundo
          </label>
        </div>
        <svg
          className="m34__tela"
          viewBox={`0 0 ${COLS * CELL} ${ROWS * CELL}`}
          role="img"
          aria-label={`${SCENES.find((s) => s.id === scene)!.label} com ${z.label.toLowerCase()}: contraste ${contrastText}, halo em ${formatNumber(r.halo * 100, 0)} % das áreas escuras.`}
        >
          {showZones
            ? r.zones.map((b, k) => (
                <rect
                  key={k}
                  x={(k % z.cols) * zw * CELL}
                  y={Math.floor(k / z.cols) * zh * CELL}
                  width={zw * CELL}
                  height={zh * CELL}
                  fill={`rgb(${grey(b)} ${grey(b)} ${grey(b * 0.95)})`}
                  stroke="#2a3034"
                  strokeWidth={0.5}
                />
              ))
            : r.shown.map((v, i) => {
                const g = grey(v);
                return (
                  <rect
                    key={i}
                    x={(i % COLS) * CELL}
                    y={Math.floor(i / COLS) * CELL}
                    width={CELL + 0.3}
                    height={CELL + 0.3}
                    fill={`rgb(${g} ${g} ${g})`}
                  />
                );
              })}
        </svg>
        <div className="m34__numeros">
          <p className="m34__numero">
            <span>Contraste na cena</span>
            <strong data-contraste>{contrastText}</strong>
          </p>
          <p className="m34__numero">
            <span>Áreas escuras com halo</span>
            <strong data-halo>{formatNumber(r.halo * 100, 0)} %</strong>
          </p>
          <p className="m34__numero">
            <span>Consumo da luz de fundo</span>
            <strong data-consumo>{formatNumber(r.power * 100, 0)} %</strong>
          </p>
        </div>
        <p className="lw__note">
          A imagem está clareada para mostrar os tons escuros; a tela de verdade é bem mais escura
          nas sombras.
        </p>
      </div>
    </section>
  );
}
