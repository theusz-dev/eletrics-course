/*
 * Lesson 37.4: step a pointer over `uint16_t leituras[4]` and watch the
 * address, the bytes it points at, and what happens past the end.
 */
import { useId, useState } from 'react';
import MemoryView from '../embarcados/MemoryView';
import { formatAddress } from '../embarcados/memoria';
import { formatNumber } from '../m00/formato';
import {
  BASE,
  arrayValues,
  cells,
  deref,
  initial,
  pointerValue,
  reset,
  setElem,
  step,
  targetAddresses,
  where,
  write,
} from './ponteiros';
import '../m00/widget.css';
import '../embarcados/embarcados.css';

export default function PonteiroNaMemoria() {
  const titleId = useId();
  const [s, setS] = useState(initial);
  const p = pointerValue(s);
  const w = where(s);
  const v = deref(s);
  const type = s.elem === 2 ? 'uint16_t' : 'uint8_t';
  const danger = w === 'array' ? [] : targetAddresses(s);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Ponteiros</p>
        <h3 className="lw__title" id={titleId}>
          Um ponteiro andando pela memória
        </h3>
        <p className="lw__lead">
          Dezesseis bytes da RAM: o vetor <code>uint16_t leituras[4]</code> e, logo depois, o
          próprio ponteiro <code>p</code>. A borda cor de cobre marca para onde <code>p</code>{' '}
          aponta.
        </p>
      </div>
      <div className="lw__body">
        <MemoryView
          cells={cells(s)}
          label="Memória de 0x20000100 a 0x2000010F"
          target={targetAddresses(s)}
          pointer="p"
          danger={danger}
          alt={['p']}
        />
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Tipo do ponteiro</span>
            <select
              value={s.elem}
              onChange={(e) => setS((x) => setElem(x, Number(e.target.value) as 1 | 2))}
            >
              <option value={2}>uint16_t *p (anda 2 bytes)</option>
              <option value={1}>uint8_t *p (anda 1 byte)</option>
            </select>
          </label>
        </div>
        <div className="emb__tabs" role="group" aria-label="Comandos">
          <button type="button" className="lw__btn" onClick={() => setS(reset)}>
            p = &amp;leituras[0];
          </button>
          <button type="button" className="lw__btn" onClick={() => setS((x) => step(x, 1))}>
            p++;
          </button>
          <button type="button" className="lw__btn" onClick={() => setS((x) => step(x, -1))}>
            p--;
          </button>
          <button
            type="button"
            className="lw__btn"
            onClick={() => setS((x) => write(x, (deref(x) ?? 0) + 1))}
          >
            (*p)++;
          </button>
          <button type="button" className="lw__btn" onClick={() => setS(initial)}>
            Recomeçar
          </button>
        </div>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>p (o endereço)</span>
            <strong data-p>{formatAddress(p)}</strong>
          </p>
          <p className="emb__tile">
            <span>p − &amp;leituras[0]</span>
            <strong>
              {formatNumber((p - BASE) / s.elem, 1)} elementos = {p - BASE} bytes
            </strong>
          </p>
          <p className={`emb__tile ${w === 'array' ? 'emb__tile--ok' : 'emb__tile--danger'}`}>
            <span>*p (o valor, como {type})</span>
            <strong data-valor>{v === undefined ? 'fora da janela' : formatNumber(v, 0)}</strong>
          </p>
        </div>
        <p className="lw__note emb__mono">
          leituras = {'{'} {arrayValues(s).join(', ')} {'}'}
        </p>
        <p
          className={`lw__status ${w === 'array' ? 'lw__status--ok' : 'lw__status--danger'}`}
          aria-live="polite"
          data-onde={w}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {w === 'array'
            ? 'p aponta para dentro do vetor.'
            : w === 'fora-do-vetor'
              ? 'p passou do fim do vetor. O C não avisa: *p lê e escreve o que estiver ali, até os bytes do próprio p.'
              : 'p aponta para fora do que está desenhado. Num chip de verdade, pode ser outra variável, um registrador ou uma falha de acesso.'}
        </p>
      </div>
    </section>
  );
}
