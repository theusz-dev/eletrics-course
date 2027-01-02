/*
 * Lesson 44.6: the build step that refuses a firmware too big for its slot.
 * Turn features on and off, change the optimization, and watch the script's
 * verdict and exit code.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import LogView from './LogView';
import { CHECAR_PY, checar, RAM_TOTAL, RECURSOS, SLOT_APP, tamanho, type Recurso } from './tamanho';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m44.css';

const br = (n: number) => n.toLocaleString('pt-BR');

function Barra({ usado, total, rotulo }: { usado: number; total: number; rotulo: string }) {
  const p = Math.min(100, (100 * usado) / total);
  const cls = usado > total ? 'emb__seg-danger' : usado > 0.9 * total ? 'emb__seg-c' : 'emb__seg-b';
  return (
    <div>
      <p className="emb__legend">
        <span>
          {rotulo}: {br(usado)} de {br(total)} bytes (
          {((100 * usado) / total).toFixed(1).replace('.', ',')} %)
        </span>
      </p>
      <div
        className="emb__bar"
        role="meter"
        aria-label={rotulo}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={Math.min(usado, total)}
      >
        <span className={cls} style={{ width: `${p}%` }} />
      </div>
    </div>
  );
}

export default function ChecagemDeTamanho() {
  const titleId = useId();
  const [rec, setRec] = useState<Recurso[]>(['tls', 'log-debug']);
  const [opt, setOpt] = useState<'-Os' | '-O0'>('-Os');
  const t = tamanho(rec, opt);
  const c = checar(t);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Script no build</p>
        <h3 className="lw__title" id={titleId}>
          O firmware que não cabe
        </h3>
        <p className="lw__lead">
          A flash tem 256 KB, e o bootloader ocupa os primeiros 32 KB. Ligue recursos e veja o
          script do build aceitar, avisar ou recusar o firmware.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Recursos compilados</legend>
          {RECURSOS.map((r) => (
            <label key={r.id} className="lw__check">
              <input
                type="checkbox"
                checked={rec.includes(r.id)}
                onChange={(e) =>
                  setRec((x) => (e.target.checked ? [...x, r.id] : x.filter((y) => y !== r.id)))
                }
              />
              {r.nome} <small>(+{br(r.text)} bytes de código)</small>
            </label>
          ))}
        </fieldset>
        <label className="lw__field">
          <span className="lw__legend">Otimização</span>
          <select value={opt} onChange={(e) => setOpt(e.target.value as '-Os' | '-O0')}>
            <option value="-Os">-Os (menor código)</option>
            <option value="-O0">-O0 (sem otimização, para depurar)</option>
          </select>
        </label>
        <Barra usado={t.flash} total={SLOT_APP} rotulo="Flash da aplicação" />
        <Barra usado={t.ram} total={RAM_TOTAL} rotulo="RAM estática" />
        <LogView
          label="Saída do build"
          lines={c.saida.map((text) => ({
            kind: text.startsWith('$')
              ? ('in' as const)
              : text.startsWith('ERRO') || text.startsWith('AVISO')
                ? ('err' as const)
                : ('out' as const),
            text,
          }))}
        />
        <p
          className={`lw__status ${c.codigo ? 'lw__status--danger' : c.flash === 'aviso' || c.ram === 'aviso' ? 'lw__status--warn' : 'lw__status--ok'}`}
          aria-live="polite"
          data-codigo={c.codigo}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {c.codigo
            ? 'Build recusado: o CI fica vermelho e o arquivo não vai para a atualização remota.'
            : c.flash === 'aviso' || c.ram === 'aviso'
              ? 'Build aceito, com aviso: a próxima funcionalidade provavelmente não cabe.'
              : 'Build aceito.'}
        </p>
        <CodeListing code={CHECAR_PY} label="checar_tamanho.py" />
      </div>
    </section>
  );
}
