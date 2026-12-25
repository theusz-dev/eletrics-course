/*
 * Lesson 24.3: match each component with its footprint. All footprints are
 * drawn at the same scale.
 */
import { useId, useState } from 'react';
import { FOOTPRINTS, QUESTIONS } from './footprints';
import '../m00/widget.css';
import './m24.css';

export default function Encaixes() {
  const titleId = useId();
  const [picked, setPicked] = useState<Record<string, string>>({});
  const right = QUESTIONS.filter((q) => picked[q.id] === q.id).length;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Encapsulamentos</p>
        <h3 className="lw__title" id={titleId}>
          Qual desenho é de qual peça?
        </h3>
        <p className="lw__lead">Os cinco desenhos estão na mesma escala, vistos de cima.</p>
      </div>
      <div className="lw__body">
        <ul className="encaixes__grade">
          {FOOTPRINTS.map((f) => (
            <li key={f.id}>
              <svg
                viewBox="-7 -5 14 10"
                role="img"
                aria-label={`Desenho ${f.id}: ${f.pads.length} ilhas ${f.drilled ? 'com furo' : 'sem furo'}`}
              >
                {f.pads.map(([x, y, w, h], i) => (
                  <g key={i}>
                    <rect
                      x={x - w / 2}
                      y={y - h / 2}
                      width={w}
                      height={h}
                      rx={f.drilled ? w / 2 : 0.1}
                      fill="#e0a13c"
                    />
                    {f.drilled && <circle cx={x} cy={y} r={0.45} fill="#05080a" />}
                  </g>
                ))}
              </svg>
              <span>Desenho {f.id}</span>
            </li>
          ))}
        </ul>
        <div className="lw__controls lw__controls--cols">
          {QUESTIONS.map((q) => (
            <label key={q.id} className="lw__group">
              <span className="lw__legend">{q.component}</span>
              <select
                value={picked[q.id] ?? ''}
                onChange={(e) => setPicked({ ...picked, [q.id]: e.target.value })}
              >
                <option value="">Escolha o desenho</option>
                {FOOTPRINTS.map((f) => (
                  <option key={f.id} value={f.id}>
                    Desenho {f.id}
                  </option>
                ))}
              </select>
              {picked[q.id] && (
                <span>{picked[q.id] === q.id ? `Certo. ${q.clue}` : `Não é esse. ${q.clue}`}</span>
              )}
            </label>
          ))}
        </div>
        <p role="status">
          {right} de {QUESTIONS.length} encaixes certos.
        </p>
      </div>
    </section>
  );
}
