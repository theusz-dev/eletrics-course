/*
 * Lesson 42.7: size each task's stack from its deepest call chain and watch
 * the high-water mark.
 */
import { useId, useState } from 'react';
import {
  STACK_TASKS,
  activeFrames,
  contextBytes,
  heapUse,
  stackUse,
  type StackOptions,
} from './pilha';
import { formatNumber } from '../m00/formato';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m42.css';

const SIZES = [64, 128, 256, 512];

export default function PilhasDasTarefas() {
  const titleId = useId();
  const base = useId();
  const [o, setO] = useState<StackOptions>({ printf: false, localBuffer: false, fpu: false });
  const [words, setWords] = useState<number[]>([128, 128, 128]);
  const uses = STACK_TASKS.map((t, i) => stackUse(t, words[i]!, o));
  const over = uses.filter((u) => u.overflow).length;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Pilhas</p>
        <h3 className="lw__title" id={titleId}>
          Quanto de pilha cada tarefa precisa
        </h3>
        <p className="lw__lead">
          A pilha de uma tarefa precisa caber a cadeia de chamadas mais funda dela, mais o contexto
          que o kernel salva a cada troca. O tamanho vai no xTaskCreate, em palavras de 4 bytes.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__group">
          <label className="lw__check">
            <input
              type="checkbox"
              checked={o.printf}
              onChange={(e) => setO({ ...o, printf: e.target.checked })}
            />
            O Sensor e a Rede chamam uma função de log com printf
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={o.localBuffer}
              onChange={(e) => setO({ ...o, localBuffer: e.target.checked })}
            />
            A Rede monta o JSON num char json[512] local
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={o.fpu}
              onChange={(e) => setO({ ...o, fpu: e.target.checked })}
            />
            As tarefas usam a FPU (o contexto cresce de 64 para {contextBytes(true)} bytes)
          </label>
        </div>
        <div className="m42__cols">
          {STACK_TASKS.map((t, i) => {
            const u = uses[i]!;
            const id = `${base}-${t.id}`;
            return (
              <div
                key={t.id}
                className="m42__card"
                data-tarefa={t.id}
                data-estouro={u.overflow ? 'sim' : 'nao'}
              >
                <h4>{t.name}</h4>
                <label className="lw__field" htmlFor={id}>
                  <span className="lw__legend">Pilha de {t.name}</span>
                  <select
                    id={id}
                    value={words[i]}
                    onChange={(e) =>
                      setWords((w) => w.map((x, j) => (j === i ? Number(e.target.value) : x)))
                    }
                  >
                    {SIZES.map((s) => (
                      <option key={s} value={s}>
                        {s} palavras ({formatNumber(s * 4, 0)} bytes)
                      </option>
                    ))}
                  </select>
                </label>
                <div
                  className={`m42__bar ${u.overflow ? 'm42__bar--over' : ''}`}
                  aria-hidden="true"
                >
                  <span style={{ width: `${Math.min(100, (u.peak / u.size) * 100)}%` }} />
                </div>
                <p className="emb__mono">
                  pico {formatNumber(u.peak, 0)} de {formatNumber(u.size, 0)} bytes
                </p>
                <p
                  className={`lw__status ${u.overflow ? 'lw__status--danger' : u.watermark < 16 ? 'lw__status--warn' : 'lw__status--ok'}`}
                >
                  <span className="lw__status-dot" aria-hidden="true" />
                  <span>
                    {u.overflow
                      ? 'Estouro: vApplicationStackOverflowHook dispara (ou, sem a verificação, a pilha invade a memória vizinha).'
                      : `Marca d'água: ${u.watermark} palavras nunca usadas.`}
                  </span>
                </p>
                <ul className="m42__muted">
                  {activeFrames(t, o).map((f) => (
                    <li key={f.fn}>
                      {f.fn}: {f.bytes} bytes
                    </li>
                  ))}
                  <li>contexto salvo: {contextBytes(o.fpu)} bytes</li>
                </ul>
              </div>
            );
          })}
        </div>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Heap usado pelas três tarefas</span>
            <strong>{formatNumber(heapUse(words), 0)} bytes</strong>
          </p>
          <p className={`emb__tile ${over ? 'emb__tile--danger' : 'emb__tile--ok'}`}>
            <span>Pilhas estouradas</span>
            <strong data-estouros={over}>{over}</strong>
          </p>
        </div>
      </div>
    </section>
  );
}
