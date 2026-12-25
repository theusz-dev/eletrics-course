/*
 * Lesson 34.6: what the screen of a 6,1" phone draws, OLED against LCD, for
 * different pictures and brightness. The LCD pays for the backlight whatever
 * the picture; the OLED pays for the light of each subpixel.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { findPicture, lcdPower, oledPower, PICTURES } from './oled';
import '../m00/widget.css';
import './m34.css';

const MAX_W = 2.5;

export default function OledOuLcd() {
  const titleId = useId();
  const [pictureId, setPictureId] = useState('branca');
  const [brightness, setBrightness] = useState(1);
  const picture = findPicture(pictureId);
  const oled = oledPower(picture, brightness);
  const lcd = lcdPower(brightness);
  const bars = [
    { label: 'LCD', value: lcd, color: '#8ab4ff' },
    { label: 'OLED', value: oled, color: '#48d17a' },
  ];

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">OLED × LCD</p>
        <h3 className="lw__title" id={titleId}>
          Quem gasta menos depende da imagem
        </h3>
        <p className="lw__lead">
          Tela de celular de 6,1&quot;, valores típicos. O LCD paga pela luz de fundo, qualquer que
          seja a imagem. O OLED paga pela luz de cada subpixel aceso.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <fieldset className="lw__group">
            <legend className="lw__legend">Imagem</legend>
            <div className="lw__choices">
              {PICTURES.map((p) => (
                <label key={p.id} className="lw__choice">
                  <input
                    type="radio"
                    name={`${titleId}-img`}
                    checked={pictureId === p.id}
                    onChange={() => setPictureId(p.id)}
                  />
                  {p.label}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="lw__group">
            <span className="lw__legend">Brilho da tela</span>
            <input
              type="range"
              min={0.1}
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
          viewBox="0 0 300 110"
          role="img"
          aria-label={`Com ${picture.label.toLowerCase()} e brilho de ${formatNumber(brightness * 100, 0)} %: LCD ${formatNumber(lcd, 2)} W, OLED ${formatNumber(oled, 2)} W.`}
        >
          {bars.map((b, i) => (
            <g key={b.label} transform={`translate(0 ${20 + i * 45})`}>
              <text x={10} y={18}>
                {b.label}
              </text>
              <rect
                x={60}
                y={4}
                width={(b.value / MAX_W) * 220}
                height={20}
                rx={3}
                fill={b.color}
              />
              <text x={64 + (b.value / MAX_W) * 220} y={18}>
                {formatNumber(b.value, 2)} W
              </text>
            </g>
          ))}
        </svg>
        <div className="m34__numeros">
          <p className="m34__numero">
            <span>LCD</span>
            <strong data-lcd>{formatNumber(lcd, 2)} W</strong>
          </p>
          <p className="m34__numero">
            <span>OLED</span>
            <strong data-oled>{formatNumber(oled, 2)} W</strong>
          </p>
        </div>
        <div role="status">
          {oled > lcd ? (
            <p className="lw__status lw__status--warn">
              Com a tela quase toda clara, o OLED gasta mais: o azul orgânico é o menos eficiente.
            </p>
          ) : (
            <p className="lw__status lw__status--ok">
              O OLED gasta {formatNumber((1 - oled / lcd) * 100, 0)} % menos: os pixels pretos estão
              apagados de verdade.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
