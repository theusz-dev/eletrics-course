/*
 * Lesson 40.9: a data logger with an I2C sensor and an SPI flash. Pick a
 * build, run it, read back the flash and find the defect.
 */
import { useId, useState } from 'react';
import { LOGGER_CASES, runLogger, type LoggerBug } from './bancada';
import Palco from '../embarcados/Palco';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m40.css';

export default function BancadaDoRegistrador({ poster }: { poster?: string }) {
  const titleId = useId();
  const selId = useId();
  const [build, setBuild] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const c = build > 0 ? LOGGER_CASES[build - 1]! : null;
  const bug: LoggerBug = c ? c.bug : 'nenhum';
  const run = runLogger(bug);
  const chosen = c ? answers[c.build] : undefined;
  const solved = LOGGER_CASES.filter((k) => answers[k.build] === k.answer).length;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Oficina</p>
        <h3 className="lw__title" id={titleId}>
          Sete registradores de dados com defeito
        </h3>
        <p className="lw__lead">
          Um sensor I2C de temperatura e umidade e uma flash SPI. A placa mede quatro vezes, grava
          cada medida e depois lê tudo de volta. Cada placa tem um defeito de hardware ou de
          firmware.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="logger-bench"
          label="A bancada do registrador de dados"
          description="Placa de estudo, sensor I2C e flash SPI na protoboard, com o analisador lógico nos seis sinais."
          poster={poster}
        />
        <label className="lw__field" htmlFor={selId}>
          <span className="lw__legend">Placa</span>
          <select id={selId} value={build} onChange={(e) => setBuild(Number(e.target.value))}>
            <option value={0}>Versão de referência (sem defeito)</option>
            {LOGGER_CASES.map((k) => (
              <option key={k.build} value={k.build}>
                Placa {k.build}
                {answers[k.build] === k.answer ? ' (resolvida)' : ''}
              </option>
            ))}
          </select>
        </label>
        {c && (
          <p className="lw__note" data-queixa>
            <strong>Queixa:</strong> {c.complaint}
          </p>
        )}
        <pre className="m40__log" data-serial>
          {[...run.boot, ...(run.saved.length ? ['lendo o registro:', ...run.saved] : [])].join(
            '\n',
          )}
        </pre>
        {c && (
          <fieldset className="lw__group">
            <legend className="lw__legend">Qual é o defeito?</legend>
            <div className="lw__choices lw__choices--stack">
              {c.options.map((o, i) => (
                <label key={i} className="lw__choice">
                  <input
                    type="radio"
                    name={`registrador-${c.build}`}
                    checked={chosen === i}
                    onChange={() => setAnswers((a) => ({ ...a, [c.build]: i }))}
                  />
                  {o}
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
            {chosen === c.answer
              ? `${c.kind === 'hardware' ? 'Hardware. ' : 'Firmware. '}${c.explain}`
              : 'Ainda não. Compare com a versão de referência: o que chegou a acontecer e o que não?'}
          </p>
        )}
        <p className="lw__note" data-resolvidas={solved}>
          Placas resolvidas: {solved} de {LOGGER_CASES.length}
        </p>
      </div>
    </section>
  );
}
