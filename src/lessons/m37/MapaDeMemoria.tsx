/*
 * Lesson 37.5: tick declarations and see which section each goes to, how
 * much flash and RAM they take, and how deep a recursive function can go
 * before the stack runs into the heap.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { DECLS, FLASH, FRAME, RAM, maxDepth, ramLayout } from './mapa';
import '../m00/widget.css';
import '../embarcados/embarcados.css';

const pct = (n: number, total: number) => `${Math.min(100, (n / total) * 100)}%`;
const b = (n: number) => `${formatNumber(n, 0)} B`;

export default function MapaDeMemoria() {
  const titleId = useId();
  const [sel, setSel] = useState<Set<string>>(
    () => new Set(['codigo', 'versao', 'contador', 'limite']),
  );
  const [depth, setDepth] = useState(10);
  const [last, setLast] = useState('codigo');
  const l = ramLayout(sel, depth);
  const info = DECLS.find((d) => d.id === last)!;

  function toggle(id: string) {
    setLast(id);
    setSel((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Mapa de memória</p>
        <h3 className="lw__title" id={titleId}>
          Onde cada variável vai parar
        </h3>
        <p className="lw__lead">
          Um microcontrolador pequeno, com 32 KB de flash e 8 KB de RAM. Marque as linhas que o
          programa tem e veja a memória encher.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Declarações do programa</legend>
          <div className="lw__choices lw__choices--stack">
            {DECLS.map((d) => (
              <label key={d.id} className="lw__check">
                <input
                  type="checkbox"
                  checked={sel.has(d.id)}
                  onChange={() => toggle(d.id)}
                  disabled={d.id === 'codigo'}
                />
                <span className="emb__mono" style={{ fontSize: '0.8125rem' }}>
                  {d.code}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <p className="lw__note" aria-live="polite">
          <strong>{info.section}</strong>: {info.why}
        </p>
        <div className="emb__reg">
          <p className="lw__legend">
            Flash: {b(l.flash)} de {b(FLASH)}
          </p>
          <div className="emb__bar" aria-hidden="true">
            <span className="emb__seg-a" style={{ width: pct(l.flash, FLASH) }} />
          </div>
          <p className="lw__legend">RAM (do endereço mais baixo para o mais alto)</p>
          <div
            className="emb__bar"
            role="img"
            aria-label={`RAM: .data ${l.data} bytes, .bss ${l.bss}, heap ${l.heap}, livre ${l.free}, pilha ${l.stack}`}
          >
            <span className="emb__seg-b" style={{ width: pct(l.data, RAM) }} />
            <span className="emb__seg-c" style={{ width: pct(l.bss, RAM) }} />
            <span className="emb__seg-d" style={{ width: pct(l.heap, RAM) }} />
            <span style={{ flex: 1 }} />
            <span
              className={l.collision ? 'emb__seg-danger' : 'emb__seg-a'}
              style={{ width: pct(l.stack, RAM) }}
            />
          </div>
          <p className="emb__legend">
            <span>
              <i className="emb__seg-b" />
              .data {b(l.data)}
            </span>
            <span>
              <i className="emb__seg-c" />
              .bss {b(l.bss)}
            </span>
            <span>
              <i className="emb__seg-d" />
              heap {b(l.heap)}
            </span>
            <span>
              <i className="emb__seg-a" />
              pilha {b(l.stack)} (cresce para baixo)
            </span>
          </p>
        </div>
        <label className="lw__range">
          <span className="lw__range-head">
            <span>Profundidade de uma função recursiva ({FRAME} bytes por chamada)</span>
            <output className="emb__mono">{depth}</output>
          </span>
          <input
            type="range"
            min={0}
            max={120}
            value={depth}
            onChange={(e) => setDepth(Number(e.target.value))}
          />
        </label>
        <div className="emb__tiles">
          <p className={`emb__tile ${l.collision ? 'emb__tile--danger' : 'emb__tile--ok'}`}>
            <span>RAM livre</span>
            <strong data-livre>{l.collision ? 'nenhuma' : b(l.free)}</strong>
          </p>
          <p className="emb__tile">
            <span>Profundidade máxima que cabe</span>
            <strong data-maximo>{formatNumber(Math.max(0, maxDepth(sel)), 0)}</strong>
          </p>
        </div>
        <p
          className={`lw__status ${l.collision ? 'lw__status--danger' : 'lw__status--ok'}`}
          aria-live="polite"
          data-colisao={l.collision ? 'sim' : 'nao'}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {l.collision
            ? 'A pilha invadiu o heap e as variáveis globais. Nenhum aviso: o programa passa a ler lixo, trava ou reinicia.'
            : 'Tudo cabe, por enquanto.'}
        </p>
      </div>
    </section>
  );
}
