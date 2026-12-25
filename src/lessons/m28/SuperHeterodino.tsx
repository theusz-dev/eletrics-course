/*
 * Lesson 28.6: tune a superheterodyne receiver. The dial moves the local
 * oscillator, the mixer brings the wanted station to 455 kHz, and the
 * preselector's quality factor decides whether the image gets in too.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { tunedResponse } from './sinais';
import { DIAL_MAX, DIAL_MIN, IF, imageOf, localOscillator, reception, STATIONS } from './superhet';
import '../m00/widget.css';
import './m28.css';

const W = 480;
const H = 200;
const F0 = 400e3;
const F1 = 2800e3;

export default function SuperHeterodino() {
  const titleId = useId();
  const [dial, setDial] = useState(890e3);
  const [q, setQ] = useState(0);

  const lo = localOscillator(dial);
  const image = imageOf(dial);
  const r = reception(dial, q);

  const curve: string[] = [];
  if (q > 0) {
    for (let k = 0; k <= 200; k++) {
      const f = F0 + ((F1 - F0) * k) / 200;
      curve.push(
        `${sx(f).toFixed(1)},${(H - 30 - tunedResponse(f, dial, q) * (H - 60)).toFixed(1)}`,
      );
    }
  }

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Receptor super-heteródino</p>
        <h3 className="lw__title" id={titleId}>
          Sintonize sem deixar a imagem entrar
        </h3>
        <p className="lw__lead">
          O oscilador local fica sempre 455 kHz acima do dial. Gire o dial e, depois, aumente o Q do
          circuito sintonizado que fica antes do misturador.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__group">
            <span className="lw__legend">Dial</span>
            <input
              type="range"
              min={DIAL_MIN}
              max={DIAL_MAX}
              step={10e3}
              value={dial}
              onChange={(e) => setDial(Number(e.target.value))}
            />
            <output data-dial>{formatNumber(dial / 1000, 0)} kHz</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Q do pré-seletor (0 = sem pré-seletor)</span>
            <input
              type="range"
              min={0}
              max={150}
              step={5}
              value={q}
              onChange={(e) => setQ(Number(e.target.value))}
            />
            <output data-q>{formatNumber(q, 0)}</output>
          </label>
        </div>
        <svg
          className="m28__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Espectro de 400 a 2.800 kHz. Dial em ${formatNumber(dial / 1000, 0)} kHz, oscilador local em ${formatNumber(lo / 1000, 0)} kHz e frequência imagem em ${formatNumber(image / 1000, 0)} kHz.`}
        >
          <line x1={20} x2={W - 10} y1={H - 30} y2={H - 30} className="m28__grade" />
          {curve.length > 0 && (
            <polyline className="m28__curva m28__curva--c" points={curve.join(' ')} />
          )}
          {STATIONS.map((s) => (
            <g key={s.id}>
              <line
                x1={sx(s.frequency)}
                x2={sx(s.frequency)}
                y1={H - 30}
                y2={H - 30 - (s.level / 90) * (H - 60)}
                className="m28__raia"
              />
            </g>
          ))}
          <line x1={sx(dial)} x2={sx(dial)} y1={18} y2={H - 30} className="m28__marca" />
          <text x={sx(dial)} y={14} textAnchor="middle">
            dial
          </text>
          <line x1={sx(lo)} x2={sx(lo)} y1={30} y2={H - 30} className="m28__raia m28__raia--b" />
          <text x={sx(lo)} y={26} textAnchor="middle">
            oscilador
          </text>
          <line x1={sx(image)} x2={sx(image)} y1={18} y2={H - 30} className="m28__marca" />
          <text x={Math.min(sx(image), W - 30)} y={14} textAnchor="middle">
            imagem
          </text>
          {[500, 1000, 1500, 2000, 2500].map((k) => (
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
            <span>Oscilador local</span>
            <strong>{formatNumber(lo / 1000, 0)} kHz</strong>
          </p>
          <p className="m28__numero">
            <span>Frequência intermediária</span>
            <strong>{formatNumber(IF / 1000, 0)} kHz</strong>
          </p>
          <p className="m28__numero">
            <span>Frequência imagem</span>
            <strong data-imagem>{formatNumber(image / 1000, 0)} kHz</strong>
          </p>
        </div>
        <div role="status" data-recepcao={r.kind}>
          {r.kind === 'nada' && (
            <p className="lw__status lw__status--warn">Só chiado: nenhuma estação neste ponto.</p>
          )}
          {r.kind === 'limpo' && r.main && (
            <p className="lw__status lw__status--ok">
              <strong>Limpo:</strong> {r.main.station.label}, {r.main.station.content}.
            </p>
          )}
          {r.kind === 'imagem' && r.main && (
            <p className="lw__status lw__status--danger">
              <strong>Estação errada:</strong> o dial diz {formatNumber(dial / 1000, 0)} kHz, mas
              você ouve a {r.main.station.label} ({r.main.station.content}), que entrou pela
              frequência imagem.
            </p>
          )}
          {r.kind === 'interferencia' && r.main && r.other && (
            <p className="lw__status lw__status--warn">
              <strong>Duas ao mesmo tempo:</strong> {r.main.station.label} ({r.main.station.content}
              ) e {r.other.station.label} ({r.other.station.content}), uma por cima da outra.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function sx(f: number) {
  return 20 + ((f - F0) / (F1 - F0)) * (W - 30);
}
