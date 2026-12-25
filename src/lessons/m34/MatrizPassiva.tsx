/*
 * Lesson 34.4: why a passive matrix runs out of contrast. With N rows, each
 * row is selected for 1/N of the time; the best the drive can do is the
 * Alt and Pleshko ratio between the RMS voltage of a pixel that should be
 * dark and of one that should stay clear. The active matrix gives each
 * subpixel a transistor and a capacitor, and the ratio stops depending on N.
 */
import { useId, useState } from 'react';
import { formatNumber, formatSI } from '../m00/formato';
import { lineTime, passiveContrast, selectionRatio, transmission, V10 } from './cristal';
import '../m00/widget.css';
import './m34.css';

const ROW_OPTIONS = [8, 16, 64, 240, 1080];
const REFRESH = 60;
/** Typical native contrast of an active-matrix LCD. */
const ACTIVE_CONTRAST = 1000;

export default function MatrizPassiva() {
  const titleId = useId();
  const [rows, setRows] = useState(16);
  const [kind, setKind] = useState<'passiva' | 'ativa'>('passiva');
  const ratio = selectionRatio(rows);
  const contrast = kind === 'passiva' ? passiveContrast(rows) : ACTIVE_CONTRAST;
  const dark = kind === 'passiva' ? transmission(V10 * ratio) : 1 / ACTIVE_CONTRAST;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Matriz de pixels</p>
        <h3 className="lw__title" id={titleId}>
          Quantas linhas cabem numa matriz
        </h3>
        <p className="lw__lead">
          A tela escreve uma linha de cada vez, {REFRESH} vezes por segundo. Na matriz passiva, cada
          pixel só recebe tensão enquanto a linha dele está sendo escrita. Na ativa, um transistor e
          um capacitor guardam a tensão até a próxima volta.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <fieldset className="lw__group">
            <legend className="lw__legend">Linhas</legend>
            <div className="lw__choices">
              {ROW_OPTIONS.map((n) => (
                <label key={n} className="lw__choice">
                  <input
                    type="radio"
                    name={`${titleId}-linhas`}
                    checked={rows === n}
                    onChange={() => setRows(n)}
                  />
                  {formatNumber(n, 0)}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="lw__group">
            <legend className="lw__legend">Matriz</legend>
            <div className="lw__choices">
              {(
                [
                  ['passiva', 'Passiva'],
                  ['ativa', 'Ativa (TFT)'],
                ] as const
              ).map(([id, label]) => (
                <label key={id} className="lw__choice">
                  <input
                    type="radio"
                    name={`${titleId}-tipo`}
                    checked={kind === id}
                    onChange={() => setKind(id)}
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="m34__amostra">
          <div className="lw__group">
            <div className="m34__cor" style={{ background: '#f4f4ee' }} aria-hidden="true" />
            <p className="lw__note">Pixel que deve ficar claro</p>
          </div>
          <div className="lw__group">
            <div
              className="m34__cor"
              style={{
                background: `rgb(${Math.round(244 * dark)} ${Math.round(244 * dark)} ${Math.round(238 * dark)})`,
              }}
              aria-hidden="true"
            />
            <p className="lw__note">Pixel que deve ficar escuro</p>
          </div>
        </div>
        <div className="m34__numeros">
          <p className="m34__numero">
            <span>Tempo para escrever uma linha</span>
            <strong>{formatSI(lineTime(rows, REFRESH), 's')}</strong>
          </p>
          <p className="m34__numero">
            <span>Razão entre ligado e desligado</span>
            <strong>
              {kind === 'passiva' ? formatNumber(ratio, 3) : 'não depende das linhas'}
            </strong>
          </p>
          <p className="m34__numero">
            <span>Contraste</span>
            <strong data-contraste>{formatNumber(contrast, contrast < 10 ? 1 : 0)}:1</strong>
          </p>
        </div>
        <div role="status">
          {contrast < 2 ? (
            <p className="lw__status lw__status--danger">
              Sem contraste útil: o pixel que deveria ficar escuro fica quase tão claro quanto os
              outros.
            </p>
          ) : contrast < 10 ? (
            <p className="lw__status lw__status--warn">
              Dá para ler, como num display de caracteres, mas o escuro fica acinzentado e muda com
              o ângulo.
            </p>
          ) : (
            <p className="lw__status lw__status--ok">
              Contraste de tela de verdade. É por isso que toda tela com muitas linhas usa matriz
              ativa.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
