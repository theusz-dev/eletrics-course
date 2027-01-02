/*
 * Lesson 41.7: a device comes back from the field. What can the technician
 * read, given what the firmware saved and where?
 */
import { useId, useState } from 'react';
import {
  DIAGNOSIS,
  INCIDENTS,
  STORAGE_INFO,
  bench,
  type Incident,
  type Options,
  type Storage,
} from './campo';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m41.css';

const STORES: readonly (Storage | 'nenhum')[] = ['nenhum', 'ram', 'noinit', 'flash'];
const STORE_LABEL: Record<Storage | 'nenhum', string> = {
  nenhum: 'Nenhum',
  ram: 'RAM comum',
  noinit: 'RAM .noinit',
  flash: 'Flash',
};

export default function LogDeCampo() {
  const titleId = useId();
  const logId = useId();
  const [inc, setInc] = useState<Incident>('watchdog');
  const [o, setO] = useState<Options>({
    logIn: 'ram',
    resetCause: false,
    faultRecord: false,
    flushOnFault: false,
  });
  const v = bench(inc, o);
  const info = INCIDENTS.find((i) => i.id === inc)!;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Diagnóstico em campo</p>
        <h3 className="lw__title" id={titleId}>
          O equipamento voltou do cliente
        </h3>
        <p className="lw__lead">
          Escolha o que o firmware guarda e onde. Depois veja o que o técnico consegue ler na
          bancada e se dá para achar a causa.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tabs" role="group" aria-label="Incidente">
          {INCIDENTS.map((i) => (
            <button
              key={i.id}
              type="button"
              className="lw__btn"
              aria-pressed={inc === i.id}
              onClick={() => setInc(i.id)}
            >
              {i.label}
            </button>
          ))}
        </div>
        <p className="lw__note">{info.story}</p>
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field" htmlFor={logId}>
            <span className="lw__legend">Onde fica o log</span>
            <select
              id={logId}
              value={o.logIn}
              onChange={(e) => setO({ ...o, logIn: e.target.value as Storage | 'nenhum' })}
            >
              {STORES.map((s) => (
                <option key={s} value={s}>
                  {STORE_LABEL[s]}
                </option>
              ))}
            </select>
          </label>
          <div className="lw__group">
            <label className="lw__check">
              <input
                type="checkbox"
                checked={o.resetCause}
                onChange={(e) => setO({ ...o, resetCause: e.target.checked })}
              />
              Guardar a causa do reset no boot
            </label>
            <label className="lw__check">
              <input
                type="checkbox"
                checked={o.faultRecord}
                onChange={(e) => setO({ ...o, faultRecord: e.target.checked })}
              />
              O HardFault guarda PC, LR e CFSR antes de reiniciar
            </label>
            <label className="lw__check">
              <input
                type="checkbox"
                checked={o.flushOnFault}
                onChange={(e) => setO({ ...o, flushOnFault: e.target.checked })}
              />
              O HardFault copia o log para a flash
            </label>
          </div>
        </div>
        <p className="m41__muted">{STORAGE_INFO[o.logIn]}</p>
        <pre
          className="m41__log"
          tabIndex={0}
          aria-label="O que o técnico lê na bancada"
          data-linhas={v.lines.length}
        >
          {v.lines.length ? v.lines.join('\n') : '(nada: só o relato do cliente)'}
        </pre>
        <p
          className={`lw__status ${v.diagnosed ? 'lw__status--ok' : 'lw__status--warn'}`}
          aria-live="polite"
          data-diagnostico={v.diagnosed ? 'sim' : 'nao'}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          <span>
            {v.diagnosed
              ? DIAGNOSIS[inc]
              : `Faltam pistas: ${v.found} de ${v.needed} encontradas. O técnico só consegue chutar.`}
          </span>
        </p>
      </div>
    </section>
  );
}
