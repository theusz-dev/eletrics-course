/*
 * Lesson 32.4: the window of samples. Choose a gesture, the sample rate and
 * the length of the window; see the three axes as the microcontroller reads
 * them, the numbers the window holds and the features it boils down to.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import {
  GESTURES,
  apparentFrequency,
  features,
  findGesture,
  take,
  windowSize,
  type GestureId,
} from './acelerometro';
import '../m00/widget.css';
import './m32.css';

const W = 480;
const H = 220;
const RATES = [6, 8, 25, 50, 100];
const WINDOWS = [0.5, 1, 2];
const AXIS = ['x', 'y', 'z'] as const;
const CLASS = ['m32__curva', 'm32__curva m32__curva--c', 'm32__curva m32__curva--b'];

export default function JanelaDoAcelerometro() {
  const titleId = useId();
  const [gid, setG] = useState<GestureId>('sacudir');
  const [fs, setFs] = useState(50);
  const [win, setWin] = useState(2);
  const g = findGesture(gid);
  const tk = take(g, { fs, window: win, seed: 4, noise: 0.03 });
  const fine = take(g, { fs: 400, window: win, seed: 4, noise: 0 });
  const feats = features(tk, fs);
  const size = windowSize(fs, win);
  const alias = g.frequency > 0 && apparentFrequency(g.frequency, fs) < g.frequency - 0.3;

  const sx = (t: number) => 30 + (t / win) * (W - 40);
  const sy = (v: number) => H / 2 - (v / 2.6) * (H / 2 - 14);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Acelerômetro</p>
        <h3 className="lw__title" id={titleId}>
          O que cabe numa janela de amostras
        </h3>
        <p className="lw__lead">
          As linhas finas são o movimento de verdade; os pontos, o que o microcontrolador lê. Em
          verde o eixo x, em azul o y, em laranja o z.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Gesto</span>
            <select value={gid} onChange={(e) => setG(e.target.value as GestureId)}>
              {GESTURES.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Taxa de amostragem</span>
            <select value={fs} onChange={(e) => setFs(Number(e.target.value))}>
              {RATES.map((r) => (
                <option key={r} value={r}>
                  {r} por segundo
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Janela</span>
            <select value={win} onChange={(e) => setWin(Number(e.target.value))}>
              {WINDOWS.map((w) => (
                <option key={w} value={w}>
                  {formatNumber(w, w < 1 ? 1 : 0)} s
                </option>
              ))}
            </select>
          </label>
        </div>
        <svg
          className="m32__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`${g.label}: ${tk.t.length} amostras em cada um dos três eixos, ${fs} por segundo durante ${formatNumber(win, 1)} s.`}
        >
          <line x1={30} x2={W - 10} y1={sy(0)} y2={sy(0)} className="m32__grade" />
          <line x1={30} x2={W - 10} y1={sy(1)} y2={sy(1)} className="m32__grade" />
          <text x={4} y={sy(1) + 4}>
            1 g
          </text>
          <text x={4} y={sy(0) + 4}>
            0
          </text>
          {fine.axes.map((a, k) => (
            <polyline
              key={`f${k}`}
              className={CLASS[k]}
              style={{ opacity: 0.35, strokeDasharray: 'none' }}
              points={a.map((v, i) => `${sx(fine.t[i]!).toFixed(1)},${sy(v).toFixed(1)}`).join(' ')}
            />
          ))}
          {tk.axes.map((a, k) => (
            <polyline
              key={`s${k}`}
              className={CLASS[k]}
              style={{ strokeDasharray: 'none' }}
              points={a.map((v, i) => `${sx(tk.t[i]!).toFixed(1)},${sy(v).toFixed(1)}`).join(' ')}
            />
          ))}
          <text x={W - 10} y={H - 4} textAnchor="end">
            {formatNumber(win, 1)} s
          </text>
        </svg>
        <div
          className="m32__rolagem"
          tabIndex={0}
          role="region"
          aria-label="Características de cada eixo (role para os lados)"
        >
          <table className="m32__tabela">
            <caption className="lw__sr">Características de cada eixo</caption>
            <thead>
              <tr>
                <th scope="col">Eixo</th>
                <th scope="col">Média</th>
                <th scope="col">Quanto mexe (RMS)</th>
                <th scope="col">Frequência</th>
              </tr>
            </thead>
            <tbody>
              {feats.map((f, k) => (
                <tr key={k}>
                  <th scope="row">{AXIS[k]}</th>
                  <td>{formatNumber(f.mean, 2)} g</td>
                  <td>{formatNumber(f.rms, 2)} g</td>
                  <td data-frequencia={AXIS[k]}>
                    {f.freq > 0 ? `${formatNumber(f.freq, 1)} Hz` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="m32__numeros">
          <p className="m32__numero">
            <span>Números na janela</span>
            <strong data-numeros>{formatNumber(size.values, 0)}</strong>
          </p>
          <p className="m32__numero">
            <span>Memória (16 bits cada)</span>
            <strong>{formatNumber(size.bytes, 0)} bytes</strong>
          </p>
          <p className="m32__numero">
            <span>Características</span>
            <strong>9</strong>
          </p>
        </div>
        <div role="status">
          {alias ? (
            <p className="lw__status lw__status--danger">
              <strong>Amostragem lenta demais.</strong> O movimento tem{' '}
              {formatNumber(g.frequency, 0)} Hz e, lido {fs} vezes por segundo, parece ter{' '}
              {formatNumber(apparentFrequency(g.frequency, fs), 0)} Hz. É preciso amostrar mais de
              duas vezes mais rápido que o movimento.
            </p>
          ) : (
            <p className="lw__status lw__status--ok">
              Os pontos acompanham o movimento. A janela de {formatNumber(size.values, 0)} números
              vira 9 características: média, quanto mexe e frequência de cada eixo.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
