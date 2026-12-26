/*
 * Lesson 31.9: a day of a small memory in low orbit. Choose the protection
 * and how often the software scrubs it; the grid shows each word at the end
 * of the day and the strip shows when the particles hit.
 */
import { useId, useState, type CSSProperties } from 'react';
import { formatNumber } from '../m00/formato';
import {
  PROTECTIONS,
  SCRUBS,
  inSaa,
  simulateDay,
  type ProtectionId,
  type ScrubId,
} from './radiacao';
import '../m00/widget.css';
import './m31.css';

const W = 480;
const H = 70;
const X0 = 10;
const X1 = W - 10;

export default function MemoriaSobRadiacao() {
  const titleId = useId();
  const [protection, setProtection] = useState<ProtectionId>('nenhuma');
  const [scrub, setScrub] = useState<ScrubId>('nunca');
  const day = simulateDay(protection, scrub);
  const x = (minute: number) => X0 + (minute / 1440) * (X1 - X0);
  const saa: [number, number][] = [];
  for (let m = 0; m < 1440; m++) {
    if (inSaa(m) && !inSaa(m - 1)) saa.push([m, m]);
    if (inSaa(m)) saa[saa.length - 1]![1] = m + 1;
  }

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Radiação</p>
        <h3 className="lw__title" id={titleId}>
          Um dia de memória em órbita
        </h3>
        <p className="lw__lead">
          Uma memória de 256 palavras de 32 bits. As taxas de inversão de bit estão exageradas umas
          mil vezes, para mostrar num dia o que uma memória real leva anos para mostrar.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Proteção</legend>
          <div className="lw__choices">
            {PROTECTIONS.map((p) => (
              <label key={p.id} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-protecao`}
                  checked={protection === p.id}
                  onChange={() => setProtection(p.id)}
                />
                {p.label}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="lw__group">
          <legend className="lw__legend">Varredura (scrubbing)</legend>
          <div className="lw__choices">
            {SCRUBS.map((s) => (
              <label key={s.id} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-varredura`}
                  checked={scrub === s.id}
                  onChange={() => setScrub(s.id)}
                />
                {s.label}
              </label>
            ))}
          </div>
        </fieldset>
        <svg
          className="m31__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Linha do tempo de 24 horas com ${day.upsets.length} inversões de bit. As faixas azuis são as passagens pela Anomalia do Atlântico Sul, onde as inversões se concentram.`}
        >
          {saa.map(([a, b]) => (
            <rect key={a} className="m31__eclipse" x={x(a)} y={8} width={x(b) - x(a)} height={36} />
          ))}
          {day.upsets.map((u, i) => (
            <line
              key={i}
              className="m31__marca"
              style={{ strokeDasharray: 'none', opacity: 0.7 }}
              x1={x(u.minute)}
              x2={x(u.minute)}
              y1={14}
              y2={38}
            />
          ))}
          <text x={X0} y={H - 8}>
            0 h
          </text>
          <text x={X1} y={H - 8} textAnchor="end">
            24 h; faixas azuis: Anomalia do Atlântico Sul
          </text>
        </svg>
        <div
          className="m31__memoria"
          role="img"
          aria-label={`${day.lost} palavras perdidas e ${day.corrected} corrigidas, de 256.`}
        >
          {day.words.map((w, i) => (
            <span key={i} className={`m31__palavra${w === 'ok' ? '' : ` m31__palavra--${w}`}`} />
          ))}
        </div>
        <p className="m31__legenda">
          <span style={{ '--cor': '#48d17a' } as CSSProperties}>intacta</span>
          <span style={{ '--cor': '#ffb84a' } as CSSProperties}>
            teve bit invertido e foi corrigida
          </span>
          <span style={{ '--cor': '#ff6a4a' } as CSSProperties}>perdida</span>
        </p>
        <div className="m31__numeros">
          <p className="m31__numero">
            <span>Bits invertidos no dia</span>
            <strong data-inversoes>{formatNumber(day.upsets.length, 0)}</strong>
          </p>
          <p className="m31__numero">
            <span>Palavras corrigidas</span>
            <strong>{formatNumber(day.corrected, 0)}</strong>
          </p>
          <p className="m31__numero">
            <span>Palavras perdidas</span>
            <strong data-perdidas>{formatNumber(day.lost, 0)}</strong>
          </p>
        </div>
        <div role="status" data-memoria={day.lost === 0 ? 'ok' : 'erro'}>
          {day.lost === 0 ? (
            <p className="lw__status lw__status--ok">
              <strong>Nenhuma palavra perdida.</strong> A proteção corrigiu cada inversão antes que
              outra caísse na mesma palavra.
            </p>
          ) : (
            <p className="lw__status lw__status--danger">
              <strong>{day.lost} palavras erradas</strong> no fim do dia. Se uma delas for parte do
              programa ou de um comando, o computador de bordo trava ou faz bobagem.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
