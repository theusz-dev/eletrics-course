/*
 * Lesson 37.2: the same arithmetic in different fixed-width types. Type two
 * numbers, pick the operation and the type, and see the true result, what
 * the variable keeps, and its bits.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { INT_TYPES, range, toBinary, toHex } from '../embarcados/bits';
import { PRESETS, compute, type Op } from './tipos';
import '../m00/widget.css';
import '../embarcados/embarcados.css';

function parse(s: string): number {
  const n = Number(s.replace(/\./g, '').replace(',', '.').replace('−', '-'));
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}

export default function CalculadoraDeTipos() {
  const titleId = useId();
  const [a, setA] = useState('200');
  const [b, setB] = useState('100');
  const [op, setOp] = useState<Op>('+');
  const [type, setType] = useState('uint8_t');
  const [note, setNote] = useState(PRESETS[0]!.note);
  const r = compute(parse(a), op, parse(b), type);
  const { min, max } = range(r.type);

  function preset(id: string) {
    const p = PRESETS.find((x) => x.id === id)!;
    setA(String(p.a));
    setB(String(p.b));
    setOp(p.op);
    setType(p.type);
    setNote(p.note);
  }

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Tipos de tamanho fixo</p>
        <h3 className="lw__title" id={titleId}>
          Calculadora de bits
        </h3>
        <p className="lw__lead">
          A conta é a mesma; o que muda é o tamanho da caixa onde o resultado é guardado.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tabs" role="group" aria-label="Exemplos">
          {PRESETS.map((p) => (
            <button key={p.id} type="button" className="lw__btn" onClick={() => preset(p.id)}>
              {p.label}
            </button>
          ))}
        </div>
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Primeiro número</span>
            <input inputMode="numeric" value={a} onChange={(e) => setA(e.target.value)} />
          </label>
          <label className="lw__field">
            <span className="lw__legend">Operação</span>
            <select value={op} onChange={(e) => setOp(e.target.value as Op)}>
              <option value="+">+ (soma)</option>
              <option value="-">− (subtração)</option>
              <option value="*">× (multiplicação)</option>
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Segundo número</span>
            <input inputMode="numeric" value={b} onChange={(e) => setB(e.target.value)} />
          </label>
          <label className="lw__field">
            <span className="lw__legend">Tipo da variável</span>
            <select value={type} onChange={(e) => setType(e.target.value)}>
              {INT_TYPES.map((t) => (
                <option key={t.name} value={t.name}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="emb__mono">
          {type} x = {formatNumber(parse(a), 0)} {op === '*' ? '×' : op === '-' ? '−' : '+'}{' '}
          {formatNumber(parse(b), 0)};
        </p>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Resultado da matemática</span>
            <strong>{formatNumber(r.exact, 0)}</strong>
          </p>
          <p className={`emb__tile ${r.overflow ? 'emb__tile--danger' : 'emb__tile--ok'}`}>
            <span>O que x guarda</span>
            <strong data-guardado>{formatNumber(r.stored, 0)}</strong>
          </p>
          <p className="emb__tile">
            <span>Faixa do {type}</span>
            <strong>
              {formatNumber(min, 0)} a {formatNumber(max, 0)}
            </strong>
          </p>
        </div>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Bits de x ({r.type.bits})</span>
            <strong>{toBinary(r.stored, r.type.bits)}</strong>
          </p>
          <p className="emb__tile">
            <span>Em hexadecimal</span>
            <strong>{toHex(r.stored, r.type.bits)}</strong>
          </p>
        </div>
        <p
          className={`lw__status ${r.overflow ? 'lw__status--danger' : 'lw__status--ok'}`}
          aria-live="polite"
          data-estouro={r.overflow ? 'sim' : 'nao'}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {r.overflow
            ? r.type.signed
              ? 'Estourou. Com sinal, o C não garante nada: o chip costuma dar a volta, mas o compilador pode fazer outra coisa.'
              : 'Estourou e deu a volta: sobraram só os bits que cabem.'
            : 'Coube.'}
        </p>
        <p className="lw__note">{note}</p>
      </div>
    </section>
  );
}
