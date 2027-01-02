/*
 * Lesson 37.8: a UART receive ring buffer. Bytes arrive (one or a burst) and
 * the main loop reads them; watch the indices wrap and bytes get lost when
 * the buffer is full.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import FilaEmAnel from './FilaEmAnel';
import { count, empty, full, pop, push, ring, RING_C, type Ring } from './fila';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m37.css';

const TEXT = 'LIGA 12\nDESLIGA\nSTATUS\n';
const show = (b: number) => (b === 10 ? '⏎' : b === 32 ? '␣' : String.fromCharCode(b));

export default function BufferCircular() {
  const titleId = useId();
  const [r, setR] = useState<Ring>(() => ring(8));
  const [pos, setPos] = useState(0);

  function arrive(n: number) {
    let x = r;
    let p = pos;
    for (let k = 0; k < n; k++) {
      x = push(x, TEXT.charCodeAt(p % TEXT.length));
      p++;
    }
    setR(x);
    setPos(p);
  }

  const wi = r.escrita & (r.size - 1);
  const ri = r.leitura & (r.size - 1);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Buffer circular</p>
        <h3 className="lw__title" id={titleId}>
          A fila que recebe a serial
        </h3>
        <p className="lw__lead">
          A interrupção da serial escreve cada byte que chega; o programa principal lê quando pode.
          A fila tem 8 posições e dá a volta.
        </p>
      </div>
      <div className="lw__body">
        <div className="m37__fila">
          <FilaEmAnel r={r} show={show} />
          <div>
            <div className="emb__mem" role="list" aria-label="Posições da fila">
              {r.data.map((b, i) => {
                const cls = [
                  'emb__cell',
                  b !== null ? 'emb__cell--owned' : '',
                  i === wi ? 'emb__cell--target' : '',
                ]
                  .filter(Boolean)
                  .join(' ');
                const marks = [i === wi ? 'E' : '', i === ri ? 'L' : ''].filter(Boolean).join(' ');
                return (
                  <div
                    key={i}
                    role="listitem"
                    className={cls}
                    aria-label={`Posição ${i}: ${b === null ? 'vazia' : show(b)}${marks ? `, ${marks === 'E' ? 'escrita' : marks === 'L' ? 'leitura' : 'escrita e leitura'}` : ''}`}
                  >
                    <small>[{i}]</small>
                    <strong>{b === null ? '·' : show(b)}</strong>
                    <em>{marks || ' '}</em>
                  </div>
                );
              })}
            </div>
            <p className="emb__legend">
              <span className="m37__chave">E: próxima escrita, por fora do anel</span>
              <span className="m37__chave m37__chave--l">L: próxima leitura, por dentro</span>
            </p>
          </div>
        </div>
        <div className="emb__tabs" role="group" aria-label="Eventos">
          <button type="button" className="lw__btn" onClick={() => arrive(1)}>
            Chega 1 byte
          </button>
          <button type="button" className="lw__btn" onClick={() => arrive(6)}>
            Rajada de 6 bytes
          </button>
          <button type="button" className="lw__btn lw__btn--primary" onClick={() => setR(pop)}>
            Programa lê 1 byte
          </button>
          <button
            type="button"
            className="lw__btn"
            onClick={() => {
              setR(ring(8));
              setPos(0);
            }}
          >
            Recomeçar
          </button>
        </div>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>escrita − leitura</span>
            <strong className="emb__mono">
              {r.escrita} − {r.leitura} = <span data-ocupados>{count(r)}</span>
            </strong>
          </p>
          <p className={`emb__tile ${r.perdidos ? 'emb__tile--danger' : ''}`}>
            <span>Perdidos</span>
            <strong data-perdidos>
              {r.perdidos} de {r.recebidos}
            </strong>
          </p>
          <p className="emb__tile">
            <span>O programa já leu</span>
            <strong className="emb__mono">{r.lidos.map(show).join('') || '—'}</strong>
          </p>
        </div>
        <p
          className={`lw__status ${full(r) ? 'lw__status--danger' : empty(r) ? '' : 'lw__status--ok'}`}
          aria-live="polite"
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {full(r)
            ? 'Cheia: o próximo byte vai ser descartado.'
            : empty(r)
              ? 'Vazia: fila_pegar() devolve false.'
              : `${count(r)} bytes esperando.`}
        </p>
        <CodeListing code={RING_C} label="A fila em C" />
      </div>
    </section>
  );
}
