/*
 * Lesson 34.9: how many bits per second a screen needs and which interface
 * carries them. Choose the resolution, the refresh and the bits per pixel;
 * each interface shows whether it fits and the highest refresh it allows.
 */
import { useId, useState } from 'react';
import { formatNumber, formatSI } from '../m00/formato';
import {
  dataRate,
  DEPTHS,
  findResolution,
  fits,
  framebufferBytes,
  INTERFACES,
  maxRefresh,
  RATES,
  RESOLUTIONS,
} from './video';
import '../m00/widget.css';
import './m34.css';

export default function BandaDeVideo() {
  const titleId = useId();
  const [resId, setResId] = useState('4k');
  const [hz, setHz] = useState(60);
  const [bits, setBits] = useState(24);
  const res = findResolution(resId);
  const rate = dataRate(res, hz, bits);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Sinais de vídeo</p>
        <h3 className="lw__title" id={titleId}>
          Quantos bits por segundo a tela pede
        </h3>
        <p className="lw__lead">
          Largura × altura × quadros por segundo × bits por pixel, mais uns 5 % para os intervalos
          entre linhas e quadros. Veja qual ligação dá conta.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Resolução</span>
            <select value={resId} onChange={(e) => setResId(e.target.value)}>
              {RESOLUTIONS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Quadros por segundo</span>
            <select value={hz} onChange={(e) => setHz(Number(e.target.value))}>
              {RATES.map((r) => (
                <option key={r} value={r}>
                  {r} Hz
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Cor</span>
            <select value={bits} onChange={(e) => setBits(Number(e.target.value))}>
              {DEPTHS.map((d) => (
                <option key={d.bits} value={d.bits}>
                  {d.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="m34__numeros">
          <p className="m34__numero">
            <span>Taxa necessária</span>
            <strong data-taxa>{formatSI(rate, 'bit/s')}</strong>
          </p>
          <p className="m34__numero">
            <span>Memória para um quadro</span>
            <strong>{formatSI(framebufferBytes(res, bits), 'B')}</strong>
          </p>
        </div>
        <ul className="m34__passos" aria-label="Ligações">
          {INTERFACES.map((i) => {
            const ok = fits(i, rate);
            const max = maxRefresh(i, res, bits);
            return (
              <li key={i.id} data-interface={i.id} data-cabe={ok ? 'sim' : 'nao'}>
                <span>
                  {ok ? '✓' : '✗'} {i.label} ({formatSI(i.capacity, 'bit/s')})
                </span>
                <span>
                  {ok
                    ? 'cabe'
                    : max >= 1
                      ? `até ${formatNumber(Math.floor(max), 0)} Hz`
                      : 'não cabe'}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
