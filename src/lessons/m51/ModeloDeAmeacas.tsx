/*
 * Lesson 51.1: the threat model of a connected door lock. Pick the
 * mitigations that fit 14 engineering weeks and watch each risk (likelihood
 * × impact) fall. Goal: no high risk left.
 */
import { useId, useState } from 'react';
import { AMEACAS, ORCAMENTO, SUPERFICIES, nivel, resumir, risco } from './ameacas';
import Palco from '../embarcados/Palco';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m51.css';

const NOME = { alto: 'Alto', medio: 'Médio', baixo: 'Baixo' } as const;

export default function ModeloDeAmeacas({ poster }: { poster?: string }) {
  const titleId = useId();
  const [sel, setSel] = useState<ReadonlySet<string>>(new Set());
  const r = resumir(sel);

  function toggle(id: string) {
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
        <p className="lw__kicker">Modelo de ameaças</p>
        <h3 className="lw__title" id={titleId}>
          A fechadura conectada
        </h3>
        <p className="lw__lead">
          Nove ameaças levantadas pela equipe. Risco = probabilidade × impacto, de 1 a 9. Você tem{' '}
          {ORCAMENTO} semanas de engenharia antes do lançamento: escolha o que mitigar.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="smart-lock"
          props={{
            light: r.altos ? 'vermelha' : 'verde',
            display: r.altos ? `RISCO ${r.altos}` : 'OK',
          }}
          label="A fechadura conectada"
          description={`Porta de madeira com a fechadura eletrônica. Riscos altos: ${r.altos}.`}
          poster={poster}
          height={340}
          caption="A fechadura que este módulo ataca e protege: teclado, Bluetooth, Wi-Fi e um motor no trinco."
        />
        <div className="emb__tiles">
          <p className={`emb__tile ${r.estourou ? 'emb__tile--danger' : ''}`}>
            <span>Semanas usadas</span>
            <strong data-semanas>
              {r.gasto} de {ORCAMENTO}
            </strong>
          </p>
          <p className={`emb__tile ${r.altos ? 'emb__tile--danger' : 'emb__tile--ok'}`}>
            <span>Riscos altos</span>
            <strong data-altos>{r.altos}</strong>
          </p>
          <p className="emb__tile">
            <span>Risco somado</span>
            <strong>{r.total}</strong>
          </p>
        </div>
        <ul className="m51__list">
          {AMEACAS.map((a) => {
            const m = sel.has(a.id);
            const antes = risco(a, false);
            const agora = risco(a, m);
            const nv = nivel(agora);
            return (
              <li key={a.id} className={`m51__item ${nv === 'alto' ? 'm51__item--danger' : ''}`}>
                <div className="m51__item-head">
                  <span className="m51__item-title">{a.titulo}</span>
                  <span className={`m51__chip m51__chip--${nv}`} data-risco={a.id}>
                    {m && agora !== antes ? `${antes} → ` : ''}
                    {agora} · {NOME[nv]}
                  </span>
                </div>
                <p className="m51__meta">
                  {SUPERFICIES[a.superficie]} · {a.atacante} · perde-se: {a.ativo} · P{a.p} × I{a.i}
                </p>
                <label className="lw__check">
                  <input type="checkbox" checked={m} onChange={() => toggle(a.id)} />
                  {a.mitigacao.texto} ({a.mitigacao.semanas}{' '}
                  {a.mitigacao.semanas === 1 ? 'semana' : 'semanas'})
                </label>
              </li>
            );
          })}
        </ul>
        <p
          className={`lw__status ${r.pronto ? 'lw__status--ok' : r.estourou ? 'lw__status--danger' : 'lw__status--warn'}`}
          aria-live="polite"
          data-pronto={r.pronto ? 'sim' : 'nao'}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {r.estourou
            ? `Passou ${-r.sobra} ${-r.sobra === 1 ? 'semana' : 'semanas'} do prazo. Tire algo de risco médio.`
            : r.pronto
              ? `Nenhum risco alto, e ${r.sobra === 1 ? 'sobrou 1 semana' : `sobraram ${r.sobra} semanas`}. O que ficou é o risco que a empresa aceita, por escrito.`
              : `Ainda ${r.altos === 1 ? 'há 1 risco alto' : `há ${r.altos} riscos altos`}.`}
        </p>
      </div>
    </section>
  );
}
