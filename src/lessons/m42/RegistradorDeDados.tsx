/*
 * Lesson 42.9: the logger in five tasks, a reference board and five boards
 * with one RTOS defect each.
 */
import { useId, useState } from 'react';
import { LOGGER_CASES, loggerSystem, runLogger } from './oficina';
import Gantt, { GanttLegend } from './Gantt';
import Palco from '../embarcados/Palco';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m42.css';

export default function RegistradorDeDados({ poster }: { poster?: string }) {
  const titleId = useId();
  const selId = useId();
  const [board, setBoard] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const c = LOGGER_CASES.find((x) => x.board === board);
  const bug = c?.bug ?? 'nenhum';
  const s = runLogger(bug);
  const sys = loggerSystem(bug);
  const chosen = answers[board];
  const solved = LOGGER_CASES.filter((x) => answers[x.board] === x.answer).length;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Oficina</p>
        <h3 className="lw__title" id={titleId}>
          Um registrador de dados em cinco tarefas
        </h3>
        <p className="lw__lead">
          Sensor (rajadas de 4 amostras a cada 80 ms), Filtro, Gravação, Tela e Comunicação. Compare
          cada placa com a de referência e ache o defeito.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="logger-bench"
          props={{
            analyzer: false,
            display: true,
            text: s.stuck.length ? 'SEM RESPOSTA' : `24,6 °C|GRAVADAS ${s.saved}`,
          }}
          label="O registrador de dados"
          description={`Placa de estudo com sensor, memória flash e um display que mostra ${s.stuck.length ? 'sem resposta' : `24,6 °C e ${s.saved} amostras gravadas`}.`}
          poster={poster}
        />
        <label className="lw__field" htmlFor={selId}>
          <span className="lw__legend">Placa</span>
          <select id={selId} value={board} onChange={(e) => setBoard(Number(e.target.value))}>
            <option value={0}>Referência (sem defeito)</option>
            {LOGGER_CASES.map((x) => (
              <option key={x.board} value={x.board}>
                Placa {x.board}
                {answers[x.board] === x.answer ? ' (resolvida)' : ''}
              </option>
            ))}
          </select>
        </label>
        {c && <p className="lw__note">{c.complaint}</p>}
        <Gantt res={s.res} tasks={sys.tasks} label="Linha do tempo do registrador" />
        <GanttLegend />
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Amostras medidas</span>
            <strong>{s.measured}</strong>
          </p>
          <p
            className={`emb__tile ${s.saved < s.measured ? 'emb__tile--danger' : 'emb__tile--ok'}`}
          >
            <span>Gravadas</span>
            <strong data-gravadas={s.saved}>{s.saved}</strong>
          </p>
          <p className={`emb__tile ${s.sent ? 'emb__tile--ok' : 'emb__tile--danger'}`}>
            <span>Lotes enviados</span>
            <strong>{s.sent}</strong>
          </p>
          <p className={`emb__tile ${s.drops ? 'emb__tile--danger' : 'emb__tile--ok'}`}>
            <span>Descartes nas filas</span>
            <strong>{s.drops}</strong>
          </p>
          <p className="emb__tile">
            <span>Maior espera da Gravação pelo SPI</span>
            <strong>{s.spiWait} ms</strong>
          </p>
          <p className={`emb__tile ${s.stuck.length ? 'emb__tile--danger' : 'emb__tile--ok'}`}>
            <span>Tarefas em deadlock</span>
            <strong>{s.stuck.length}</strong>
          </p>
        </div>
        {c && (
          <fieldset className="lw__group">
            <legend className="lw__legend">Qual é o defeito?</legend>
            <div className="lw__choices lw__choices--stack">
              {c.options.map((o, i) => (
                <label key={i} className="lw__choice">
                  <input
                    type="radio"
                    name={`${selId}-${board}`}
                    checked={chosen === i}
                    onChange={() => setAnswers((a) => ({ ...a, [board]: i }))}
                  />
                  <span>{o}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {c && chosen !== undefined && (
          <p
            className={`lw__status ${chosen === c.answer ? 'lw__status--ok' : 'lw__status--warn'}`}
            aria-live="polite"
            data-diagnostico={chosen === c.answer ? 'certo' : 'errado'}
          >
            <span className="lw__status-dot" aria-hidden="true" />
            <span>
              {chosen === c.answer
                ? c.explain
                : 'Ainda não. Compare a linha do tempo com a da referência.'}
            </span>
          </p>
        )}
        <p className="lw__note" data-resolvidas={solved}>
          {solved} de {LOGGER_CASES.length} placas resolvidas.
        </p>
      </div>
    </section>
  );
}
