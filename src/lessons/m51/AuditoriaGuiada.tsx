/*
 * Lesson 51.9: a guided security audit of the course door lock. Read the
 * evidence of each checklist item, mark it OK or problem, and get the
 * report with severity and fix.
 */
import { useId, useState } from 'react';
import { ITENS, relatorio, relatorioTexto, type Veredito } from './auditoria';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m51.css';

export default function AuditoriaGuiada() {
  const titleId = useId();
  const [marcas, setMarcas] = useState<Record<string, Veredito | undefined>>({});
  const r = relatorio(marcas);
  const problemas = ITENS.filter((i) => i.certo === 'problema').length;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Oficina</p>
        <h3 className="lw__title" id={titleId}>
          Auditoria da fechadura 1.4.0
        </h3>
        <p className="lw__lead">
          Doze itens da lista de verificação, cada um com a evidência que você coletou. Oito são
          problemas de verdade. Marque cada item e monte o relatório.
        </p>
      </div>
      <div className="lw__body">
        <ol className="m51__list">
          {ITENS.map((it, n) => {
            const m = marcas[it.id];
            const acertou = m !== undefined && m === it.certo;
            return (
              <li
                key={it.id}
                className={`m51__item ${m === undefined ? '' : acertou ? 'm51__item--ok' : 'm51__item--danger'}`}
                data-item={it.id}
              >
                <div className="m51__item-head">
                  <span className="m51__item-title">
                    {n + 1}. {it.pergunta}
                  </span>
                  <span className="m51__chip">{it.area}</span>
                </div>
                <pre className="m51__pre" tabIndex={0} aria-label={`Evidência: ${it.area}`}>
                  {it.evidencia}
                </pre>
                <fieldset className="lw__group">
                  <legend className="lw__sr">Veredito do item {n + 1}</legend>
                  <div className="lw__choices">
                    {(['ok', 'problema'] as const).map((v) => (
                      <label key={v} className="lw__choice">
                        <input
                          type="radio"
                          name={`${titleId}-${it.id}`}
                          checked={m === v}
                          onChange={() => setMarcas((x) => ({ ...x, [it.id]: v }))}
                        />
                        {v === 'ok' ? 'Está OK' : 'É um problema'}
                      </label>
                    ))}
                  </div>
                </fieldset>
                {m !== undefined && (
                  <p
                    className={`lw__status ${acertou ? 'lw__status--ok' : 'lw__status--danger'}`}
                    data-resultado={acertou ? 'certo' : 'errado'}
                  >
                    <span className="lw__status-dot" aria-hidden="true" />
                    {acertou ? 'Isso. ' : 'Reveja. '}
                    {it.porque}
                    {it.correcao && acertou ? ` Correção: ${it.correcao}` : ''}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Itens verificados</span>
            <strong>
              {r.respondidos} de {ITENS.length}
            </strong>
          </p>
          <p
            className={`emb__tile ${r.problemasAchados.length === problemas ? 'emb__tile--ok' : ''}`}
          >
            <span>Problemas achados</span>
            <strong data-achados>
              {r.problemasAchados.length} de {problemas}
            </strong>
          </p>
          <p className={`emb__tile ${r.falsosAlarmes.length ? 'emb__tile--warn' : ''}`}>
            <span>Alarmes falsos</span>
            <strong>{r.falsosAlarmes.length}</strong>
          </p>
        </div>
        <pre className="m51__pre" tabIndex={0} aria-label="Relatório" data-relatorio>
          {relatorioTexto(r)}
        </pre>
      </div>
    </section>
  );
}
