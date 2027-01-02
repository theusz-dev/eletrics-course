/*
 * Lesson 41.6: the cost of more boards in three styles.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import { BSP_HEADER, IFDEF_SAMPLE, STYLES, cost, type Style } from './portabilidade';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m41.css';

export default function OutraPlaca() {
  const titleId = useId();
  const rangeId = useId();
  const [style, setStyle] = useState<Style>('ifdef');
  const [boards, setBoards] = useState(2);
  const c = cost(style, boards);
  const info = STYLES.find((s) => s.id === style)!;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Portabilidade</p>
        <h3 className="lw__title" id={titleId}>
          O mesmo firmware em mais placas
        </h3>
        <p className="lw__lead">
          Um produto pequeno, com 9 arquivos e 14 lugares que dependem da placa. Escolha um estilo e
          aumente o número de placas.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tabs" role="group" aria-label="Estilo">
          {STYLES.map((s) => (
            <button
              key={s.id}
              type="button"
              className="lw__btn"
              aria-pressed={style === s.id}
              onClick={() => setStyle(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>
        <p className="lw__note">{info.how}</p>
        <label className="lw__range" htmlFor={rangeId}>
          <span className="lw__range-head">
            <span>Placas</span>
            <output className="emb__mono">{boards}</output>
          </span>
          <input
            id={rangeId}
            type="range"
            min={1}
            max={5}
            step={1}
            value={boards}
            onChange={(e) => setBoards(Number(e.target.value))}
          />
        </label>
        <div className="emb__tiles">
          <p className={`emb__tile ${c.trees > 1 ? 'emb__tile--warn' : ''}`}>
            <span>Cópias do código para manter</span>
            <strong data-copias={c.trees}>{c.trees}</strong>
          </p>
          <p
            className={`emb__tile ${c.ifdefs > 20 ? 'emb__tile--danger' : c.ifdefs > 0 ? 'emb__tile--warn' : ''}`}
          >
            <span>#if fora dos arquivos de placa</span>
            <strong data-ifdefs={c.ifdefs}>{c.ifdefs}</strong>
          </p>
          <p
            className={`emb__tile ${c.filesForNewBoard > 1 ? 'emb__tile--warn' : 'emb__tile--ok'}`}
          >
            <span>Arquivos abertos para a próxima placa</span>
            <strong data-arquivos={c.filesForNewBoard}>{c.filesForNewBoard}</strong>
          </p>
          <p className={`emb__tile ${c.fixCopies > 1 ? 'emb__tile--danger' : 'emb__tile--ok'}`}>
            <span>Lugares para corrigir um bug comum</span>
            <strong>{c.fixCopies}</strong>
          </p>
        </div>
        {style === 'ifdef' && <CodeListing code={IFDEF_SAMPLE} label="Um dos 14 lugares com #if" />}
        {style === 'bsp' && <CodeListing code={BSP_HEADER} label="bsp.h" />}
      </div>
    </section>
  );
}
