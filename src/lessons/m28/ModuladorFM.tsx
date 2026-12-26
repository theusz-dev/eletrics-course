/*
 * Lesson 28.3: an FM transmitter. Choose the deviation and the audio tone;
 * see the carrier squeeze and stretch in time, the Bessel lines of the
 * spectrum around a 100 MHz carrier, Carson's bandwidth and the noise
 * advantage over AM.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { carson, fmAdvantageDb, fmIndex, fmSpectrum } from './sinais';
import '../m00/widget.css';
import './m28.css';

const W = 480;
const H = 180;
const FC = 100e6;
/** Half the width of an FM channel in Brazil (Hz). */
const HALF_CHANNEL = 100e3;
const SPAN = 160e3;

export default function ModuladorFM() {
  const titleId = useId();
  const [df, setDf] = useState(75_000);
  const [fa, setFa] = useState(15_000);

  const beta = fmIndex(df, fa);
  const bw = carson(df, fa);
  const lines = fmSpectrum(df, fa, FC, 0.01);
  const advantage = beta > 0 ? fmAdvantageDb(beta) : 0;

  // Time view: one audio cycle; the drawn carrier swings between 10 and 40 cycles' pace.
  const n = 900;
  const wave: string[] = [];
  const audio: string[] = [];
  const swing = Math.min(df / 100_000, 1);
  let phase = 0;
  for (let k = 0; k <= n; k++) {
    const x = 30 + (k / n) * (W - 40);
    const a = Math.cos((k / n) * 2 * Math.PI);
    phase += ((2 * Math.PI * 22) / n) * (1 + 0.65 * swing * a);
    wave.push(`${x.toFixed(1)},${(H / 2 - Math.sin(phase) * 55).toFixed(1)}`);
    audio.push(`${x.toFixed(1)},${(H / 2 - a * 75).toFixed(1)}`);
  }
  const wide = bw > 2 * HALF_CHANNEL;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Transmissor FM</p>
        <h3 className="lw__title" id={titleId}>
          Empurre a frequência com o som
        </h3>
        <p className="lw__lead">
          O desvio diz quanto a frequência anda para cada lado no pico do som. Veja o que acontece
          com a largura do sinal em volta de 100 MHz.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__group">
            <span className="lw__legend">Desvio de frequência Δf</span>
            <input
              type="range"
              min={0}
              max={100_000}
              step={2500}
              value={df}
              onChange={(e) => setDf(Number(e.target.value))}
            />
            <output>{formatNumber(df / 1000, 1)} kHz</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Tom do áudio</span>
            <input
              type="range"
              min={1000}
              max={15_000}
              step={500}
              value={fa}
              onChange={(e) => setFa(Number(e.target.value))}
            />
            <output>{formatNumber(fa / 1000, 1)} kHz</output>
          </label>
        </div>
        <svg
          className="m28__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label="Sinal FM no tempo: a amplitude é constante; os ciclos ficam mais juntos quando o som está no pico positivo e mais espaçados no negativo."
        >
          <line x1={30} x2={W - 10} y1={H / 2} y2={H / 2} className="m28__grade" />
          <polyline className="m28__curva" points={wave.join(' ')} />
          <polyline className="m28__curva m28__curva--b" points={audio.join(' ')} />
          <text x={4} y={12}>
            tempo: um ciclo do tom (tracejado: o som)
          </text>
        </svg>
        <svg
          className="m28__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Espectro em volta de 100 MHz: ${lines.length} raias, largura de Carson de ${formatNumber(bw / 1000, 0)} kHz.`}
        >
          <rect
            className="m28__faixa"
            x={sx(FC - bw / 2)}
            width={sx(FC + bw / 2) - sx(FC - bw / 2)}
            y={20}
            height={H - 50}
          />
          <line
            x1={sx(FC - HALF_CHANNEL)}
            x2={sx(FC - HALF_CHANNEL)}
            y1={16}
            y2={H - 30}
            className="m28__marca"
          />
          <line
            x1={sx(FC + HALF_CHANNEL)}
            x2={sx(FC + HALF_CHANNEL)}
            y1={16}
            y2={H - 30}
            className="m28__marca"
          />
          <text x={sx(FC)} y={14} textAnchor="middle">
            canal de 200 kHz (tracejado) e largura de Carson (verde)
          </text>
          <line x1={20} x2={W - 10} y1={H - 30} y2={H - 30} className="m28__grade" />
          {lines
            .filter(([f]) => Math.abs(f - FC) <= SPAN)
            .map(([f, a], i) => (
              <line
                key={i}
                x1={sx(f)}
                x2={sx(f)}
                y1={H - 30}
                y2={H - 30 - a * (H - 70)}
                className="m28__raia"
              />
            ))}
          {[-150, -100, -50, 0, 50, 100, 150].map((k) => (
            <text key={k} x={sx(FC + k * 1000)} y={H - 12} textAnchor="middle">
              {k > 0 ? `+${k}` : k}
            </text>
          ))}
          <text x={W - 10} y={H - 2} textAnchor="end">
            kHz em volta de 100 MHz
          </text>
        </svg>
        <div className="m28__numeros">
          <p className="m28__numero">
            <span>Índice β = Δf / tom</span>
            <strong data-beta>{formatNumber(beta, 1)}</strong>
          </p>
          <p className="m28__numero">
            <span>Largura de Carson</span>
            <strong data-carson>{formatNumber(bw / 1000, 0)} kHz</strong>
          </p>
          <p className="m28__numero">
            <span>Melhora contra o chiado, 3β²(β + 1)</span>
            <strong>{beta > 0 ? `${formatNumber(advantage, 0)} dB` : '—'}</strong>
          </p>
        </div>
        <div role="status">
          {wide ? (
            <p className="lw__status lw__status--danger">
              <strong>Passou do canal.</strong> O sinal ocupa mais que 200 kHz e invade a emissora
              vizinha. No FM de rádio, o desvio máximo permitido é 75 kHz.
            </p>
          ) : (
            <p className="lw__status lw__status--ok">
              Cabe no canal de 200 kHz. Quanto maior o desvio, mais largo o sinal e mais imune ao
              chiado.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function sx(f: number) {
  return 20 + ((f - (FC - SPAN - 10e3)) / (2 * SPAN + 20e3)) * (W - 30);
}
