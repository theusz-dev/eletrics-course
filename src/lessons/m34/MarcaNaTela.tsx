/*
 * Lesson 34.6: an OLED ages where the picture stays still. A white status
 * bar stays on while the rest of the screen averages 30 % of its light; the
 * blue of the bar wears faster, and its mark shows on a grey background.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { burnIn, VISIBLE_MARK } from './oled';
import '../m00/widget.css';
import './m34.css';

export default function MarcaNaTela() {
  const titleId = useId();
  const [hours, setHours] = useState(1000);
  const [brightness, setBrightness] = useState(1);
  const mark = burnIn(hours, brightness);
  // Grey background with the bar's blue (and a little of its luminance) missing.
  const bg = 150;
  const bar = `rgb(${bg} ${bg} ${Math.round(bg * (1 - mark * 3))})`;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Envelhecimento</p>
        <h3 className="lw__title" id={titleId}>
          A barra que ficou marcada
        </h3>
        <p className="lw__lead">
          Uma barra branca parada no alto da tela, horas por dia. O resto da imagem muda e, na
          média, acende a 30 %. Quanto o azul da barra envelhece a mais que o resto?
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__group">
            <span className="lw__legend">Horas com a barra na tela</span>
            <input
              type="range"
              min={0}
              max={5000}
              step={100}
              value={hours}
              onChange={(e) => setHours(Number(e.target.value))}
            />
            <output>{formatNumber(hours, 0)} h</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Brilho da tela</span>
            <input
              type="range"
              min={0.2}
              max={1}
              step={0.05}
              value={brightness}
              onChange={(e) => setBrightness(Number(e.target.value))}
            />
            <output>{formatNumber(brightness * 100, 0)} %</output>
          </label>
        </div>
        <svg
          className="m34__tela"
          viewBox="0 0 300 160"
          role="img"
          aria-label={`Tela cinza depois de ${formatNumber(hours, 0)} horas: o azul na região da barra está ${formatNumber(mark * 100, 1)} % mais fraco.`}
        >
          <rect x={90} y={10} width={120} height={140} rx={10} fill={`rgb(${bg} ${bg} ${bg})`} />
          <rect x={90} y={18} width={120} height={14} fill={bar} />
          <text x={220} y={30}>
            barra
          </text>
        </svg>
        <div className="m34__numeros">
          <p className="m34__numero">
            <span>Azul da barra mais fraco que o resto</span>
            <strong data-marca>{formatNumber(mark * 100, 1)} %</strong>
          </p>
        </div>
        <div role="status">
          {mark >= VISIBLE_MARK ? (
            <p className="lw__status lw__status--danger">
              Marca visível num fundo cinza: a barra fica amarelada e mais escura.
            </p>
          ) : mark >= VISIBLE_MARK / 2 ? (
            <p className="lw__status lw__status--warn">
              Quase visível: só aparece num fundo cinza liso, olhando com atenção.
            </p>
          ) : (
            <p className="lw__status lw__status--ok">Sem marca perceptível.</p>
          )}
        </div>
        <p className="lw__note">
          Os valores são típicos e ilustrativos; os celulares de hoje mexem a imagem alguns pixels e
          escurecem as barras paradas justamente para atrasar isso.
        </p>
      </div>
    </section>
  );
}
