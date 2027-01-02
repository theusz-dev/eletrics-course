/*
 * Lesson 37.7: reorder the fields of a struct and watch the padding the
 * compiler adds, the size of one record and of 100 of them, and the same
 * 32-bit value in little and big endian.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import MemoryView from '../embarcados/MemoryView';
import { toBytes, toHex } from '../embarcados/bits';
import { formatNumber } from '../m00/formato';
import { SENSOR, declaration, move, structCells } from './estrutura';
import '../m00/widget.css';
import '../embarcados/embarcados.css';

const hex2 = (n: number) => n.toString(16).toUpperCase().padStart(2, '0');

export default function StructNaMemoria() {
  const titleId = useId();
  const [fields, setFields] = useState(SENSOR);
  const [packed, setPacked] = useState(false);
  const { layout, cells } = structCells(fields, packed);
  const waste = layout.size - layout.payload;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Structs e alinhamento</p>
        <h3 className="lw__title" id={titleId}>
          Os bytes escondidos de uma struct
        </h3>
        <p className="lw__lead">
          Um registro de sensor com quatro campos. Mude a ordem dos campos e veja onde o compilador
          põe bytes de preenchimento.
        </p>
      </div>
      <div className="lw__body">
        <ol className="emb__reg" aria-label="Ordem dos campos">
          {fields.map((f, i) => (
            <li
              key={f.name}
              style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}
            >
              <span className="emb__mono" style={{ flex: '1 1 12rem' }}>
                {f.type} {f.name}; <small>(offset {layout.fields[i]!.offset})</small>
              </span>
              <button
                type="button"
                className="lw__btn"
                aria-label={`Subir ${f.name}`}
                disabled={i === 0}
                onClick={() => setFields((x) => move(x, i, -1))}
              >
                ↑
              </button>
              <button
                type="button"
                className="lw__btn"
                aria-label={`Descer ${f.name}`}
                disabled={i === fields.length - 1}
                onClick={() => setFields((x) => move(x, i, 1))}
              >
                ↓
              </button>
            </li>
          ))}
        </ol>
        <label className="lw__check">
          <input type="checkbox" checked={packed} onChange={(e) => setPacked(e.target.checked)} />
          Empacotar (<code>__attribute__((packed))</code>)
        </label>
        <MemoryView
          cells={cells}
          label="Bytes da struct na memória"
          alt={['temperatura', 'leitura']}
        />
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>sizeof(leitura_t)</span>
            <strong data-tamanho>{layout.size} bytes</strong>
          </p>
          <p className={`emb__tile ${waste ? 'emb__tile--warn' : 'emb__tile--ok'}`}>
            <span>Preenchimento</span>
            <strong data-preenchimento>{waste} bytes</strong>
          </p>
          <p className="emb__tile">
            <span>Vetor de 100 registros</span>
            <strong>{formatNumber(layout.size * 100, 0)} bytes</strong>
          </p>
        </div>
        <CodeListing code={declaration(fields, packed)} label="Declaração em C" />
        {packed && (
          <p className="lw__status lw__status--warn">
            <span className="lw__status-dot" aria-hidden="true" />
            Sem preenchimento, a temperatura pode ficar num endereço que não é múltiplo de 4. O
            Cortex-M3 e o M4 leem assim mais devagar; o M0 gera uma falha de acesso se o código ler
            por um ponteiro comum.
          </p>
        )}
        <p className="lw__note">
          Endianness: 0x12345678 fica na memória como{' '}
          <strong className="emb__mono">{toBytes(0x12345678, 4).map(hex2).join(' ')}</strong> num
          ARM (little endian) e como{' '}
          <strong className="emb__mono">{toBytes(0x12345678, 4, 'big').map(hex2).join(' ')}</strong>{' '}
          em big endian, a ordem usada na rede. A temperatura {formatNumber(-125, 0)} é{' '}
          {toHex(-125, 32)}.
        </p>
      </div>
    </section>
  );
}
