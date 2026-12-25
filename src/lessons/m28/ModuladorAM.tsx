/*
 * Lesson 28.2: an AM transmitter. Choose the audio tone and the modulation
 * index; see the signal in time (with its envelope), its spectrum around the
 * 1.000 kHz carrier and what an envelope detector would give back.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { amBandwidth, amSidebandShare, amSpectrum, envelopeDistortion } from './sinais';
import '../m00/widget.css';
import './m28.css';

const W = 480;
const H = 180;
const FC = 1_000_000;
/** Carrier cycles drawn per audio cycle: the real carrier is much faster. */
const DRAWN_CYCLES = 24;
/** Width of an AM channel in Brazil (Hz). */
const CHANNEL = 10_000;

export default function ModuladorAM() {
  const titleId = useId();
  const [m, setM] = useState(0.5);
  const [fa, setFa] = useState(1000);

  // Two audio cycles, drawn at a carrier that is only DRAWN_CYCLES times faster.
  const n = 900;
  const wave: string[] = [];
  const env: string[] = [];
  const envLow: string[] = [];
  for (let k = 0; k <= n; k++) {
    const ph = (k / n) * 2 * 2 * Math.PI;
    const e = 1 + m * Math.sin(ph);
    const v = e * Math.sin(ph * DRAWN_CYCLES);
    const x = 30 + (k / n) * (W - 40);
    wave.push(`${x.toFixed(1)},${ty(v).toFixed(1)}`);
    env.push(`${x.toFixed(1)},${ty(e).toFixed(1)}`);
    envLow.push(`${x.toFixed(1)},${ty(-e).toFixed(1)}`);
  }

  const lines = amSpectrum(m, fa, FC);
  const share = amSidebandShare(m);
  const bw = amBandwidth(fa);
  const dist = envelopeDistortion(m);
  const over = m > 1;
  const wide = bw > CHANNEL;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Transmissor AM</p>
        <h3 className="lw__title" id={titleId}>
          Module a portadora com um tom
        </h3>
        <p className="lw__lead">
          Mude o índice de modulação e o tom. Em cima, o sinal no tempo; embaixo, o espectro em
          volta da portadora de 1.000 kHz.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__group">
            <span className="lw__legend">Índice de modulação m</span>
            <input
              type="range"
              min={0}
              max={1.5}
              step={0.05}
              value={m}
              onChange={(e) => setM(Number(e.target.value))}
            />
            <output data-indice>{formatNumber(m, 2)}</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Tom do áudio</span>
            <input
              type="range"
              min={300}
              max={8000}
              step={100}
              value={fa}
              onChange={(e) => setFa(Number(e.target.value))}
            />
            <output>{formatNumber(fa, 0)} Hz</output>
          </label>
        </div>
        <svg
          className="m28__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Sinal AM no tempo, com índice ${formatNumber(m, 2)}. ${over ? 'O envelope cruza o zero: sobremodulação.' : 'O envelope acompanha o tom sem cruzar o zero.'}`}
        >
          <line x1={30} x2={W - 10} y1={ty(0)} y2={ty(0)} className="m28__grade" />
          <polyline className="m28__curva" points={wave.join(' ')} />
          <polyline className="m28__curva m28__curva--b" points={env.join(' ')} />
          <polyline className="m28__curva m28__curva--b" points={envLow.join(' ')} />
          <text x={4} y={12}>
            tempo: dois ciclos do tom
          </text>
        </svg>
        <svg
          className="m28__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Espectro: portadora em 1.000 kHz e duas bandas laterais em ${formatNumber((FC - fa) / 1000, 1)} e ${formatNumber((FC + fa) / 1000, 1)} kHz, com ${formatNumber((m / 2) * 100, 0)} % da amplitude da portadora.`}
        >
          <rect
            className="m28__faixa"
            x={sx(FC - CHANNEL / 2)}
            width={sx(FC + CHANNEL / 2) - sx(FC - CHANNEL / 2)}
            y={20}
            height={H - 50}
          />
          <text x={sx(FC)} y={14} textAnchor="middle">
            canal de 10 kHz
          </text>
          <line x1={20} x2={W - 10} y1={H - 30} y2={H - 30} className="m28__grade" />
          {lines.map(([f, a], i) => (
            <line
              key={i}
              x1={sx(f)}
              x2={sx(f)}
              y1={H - 30}
              y2={H - 30 - a * (H - 70)}
              className={i === 1 ? 'm28__raia' : 'm28__raia m28__raia--b'}
            />
          ))}
          {[990, 995, 1000, 1005, 1010].map((k) => (
            <text key={k} x={sx(k * 1000)} y={H - 12} textAnchor="middle">
              {formatNumber(k, 0)}
            </text>
          ))}
          <text x={W - 10} y={H - 2} textAnchor="end">
            kHz
          </text>
        </svg>
        <div className="m28__numeros">
          <p className="m28__numero">
            <span>Largura ocupada</span>
            <strong data-banda>{formatNumber(bw / 1000, 1)} kHz</strong>
          </p>
          <p className="m28__numero">
            <span>Potência nas bandas laterais</span>
            <strong data-laterais>{formatNumber(share * 100, 0)} %</strong>
          </p>
          <p className="m28__numero">
            <span>Distorção no detector</span>
            <strong data-distorcao>{formatNumber(dist * 100, 0)} %</strong>
          </p>
        </div>
        <div role="status">
          {over ? (
            <p className="lw__status lw__status--danger">
              <strong>Sobremodulação.</strong> O envelope cruza o zero e o detector devolve um som
              achatado e distorcido, com bandas laterais extras que invadem os canais vizinhos.
            </p>
          ) : wide ? (
            <p className="lw__status lw__status--warn">
              <strong>Largo demais.</strong> Com {formatNumber(fa / 1000, 1)} kHz de áudio, as
              bandas laterais saem do canal de 10 kHz e atrapalham a emissora vizinha. As rádios AM
              cortam o áudio perto de 4,5 kHz.
            </p>
          ) : (
            <p className="lw__status lw__status--ok">
              Dentro do canal. Só {formatNumber(share * 100, 0)} % da potência leva o som; o resto
              fica na portadora.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function ty(v: number) {
  return H / 2 - (v / 2.6) * (H / 2 - 10);
}

function sx(f: number) {
  return 20 + ((f - 988_000) / 24_000) * (W - 30);
}
