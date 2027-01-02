/*
 * Lesson 46.3: C on one side, the assembly GCC generates on the other. Pick a
 * C line to light the instructions that came from it.
 */
import { useId, useState } from 'react';
import { C_EXAMPLES } from './compilador';
import CodeListing from '../embarcados/CodeListing';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m46.css';

export default function CeAssembly() {
  const titleId = useId();
  const lineId = useId();
  const [exIdx, setEx] = useState(0);
  const [vIdx, setV] = useState(0);
  const [cLine, setCLine] = useState(4);
  const ex = C_EXAMPLES[exIdx]!;
  const v = ex.variants[Math.min(vIdx, ex.variants.length - 1)]!;
  const cLines = ex.c.split('\n');
  const instrs = v.asm.filter((l) => l.c > 0 && !l.text.trim().startsWith('.'));
  const lit = instrs.filter((l) => l.c === cLine).length;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Compilador</p>
        <h3 className="lw__title" id={titleId}>
          O C e o assembly lado a lado
        </h3>
        <p className="lw__lead">
          Saída típica do GCC para Cortex-M4. A sua pode variar um pouco com a versão e as opções,
          mas as ideias são as mesmas.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tabs" role="group" aria-label="Exemplo">
          {C_EXAMPLES.map((x, i) => (
            <button
              key={x.id}
              type="button"
              className="lw__btn"
              aria-pressed={i === exIdx}
              onClick={() => {
                setEx(i);
                setV(0);
                setCLine(x.id === 'divisao' ? 2 : 4);
              }}
            >
              {x.name}
            </button>
          ))}
        </div>
        {ex.variants.length > 1 && (
          <div className="emb__tabs" role="group" aria-label="Compilação">
            {ex.variants.map((x, i) => (
              <button
                key={x.id}
                type="button"
                className="lw__btn"
                aria-pressed={i === vIdx}
                onClick={() => setV(i)}
              >
                {x.name}
              </button>
            ))}
          </div>
        )}
        <label className="lw__field" htmlFor={lineId}>
          <span className="lw__legend">Linha do C</span>
          <select id={lineId} value={cLine} onChange={(e) => setCLine(Number(e.target.value))}>
            {cLines.map((l, i) =>
              l.trim() && l.trim() !== '}' ? (
                <option key={i} value={i + 1}>
                  {i + 1}: {l.trim()}
                </option>
              ) : null,
            )}
          </select>
        </label>
        <div className="m46__cols">
          <CodeListing code={ex.c} label="Código em C" on={[cLine]} />
          <div className="emb__scroll" tabIndex={0} role="region" aria-label={`Assembly ${v.name}`}>
            <ol className="m46__asm">
              {v.asm.map((l, i) => (
                <li key={i} data-on={l.c === cLine && l.c > 0 ? 'sim' : 'nao'}>
                  {l.text}
                </li>
              ))}
            </ol>
          </div>
        </div>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Instruções no total</span>
            <strong data-total={instrs.length}>{instrs.length}</strong>
          </p>
          <p className="emb__tile">
            <span>Vindas da linha {cLine}</span>
            <strong data-da-linha={lit}>{lit}</strong>
          </p>
        </div>
        <p className="lw__note">{v.note}</p>
      </div>
    </section>
  );
}
