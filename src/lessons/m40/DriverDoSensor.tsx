/*
 * Lesson 40.6: the same sensor read by a naive driver and a robust one, with
 * one fault injected at a time.
 */
import { useId, useState } from 'react';
import { FAULTS, naive, robust, type Fault } from './driver';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m40.css';

export default function DriverDoSensor() {
  const titleId = useId();
  const faultId = useId();
  const [fault, setFault] = useState<Fault>('nenhuma');
  const n = naive(fault);
  const r = robust(fault);
  const f = FAULTS.find((x) => x.id === fault)!;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Drivers</p>
        <h3 className="lw__title" id={titleId}>
          Dois drivers para o mesmo sensor
        </h3>
        <p className="lw__lead">
          A temperatura real é 24,3 °C e a umidade, 51,2 %. Injete uma falha e compare o que cada
          driver entrega para o resto do firmware.
        </p>
      </div>
      <div className="lw__body">
        <label className="lw__field" htmlFor={faultId}>
          <span className="lw__legend">Falha</span>
          <select id={faultId} value={fault} onChange={(e) => setFault(e.target.value as Fault)}>
            {FAULTS.map((x) => (
              <option key={x.id} value={x.id}>
                {x.label}
              </option>
            ))}
          </select>
        </label>
        <p className="lw__note">{f.what}</p>
        <div className="m40__cols">
          <div className={`m40__card`} data-driver="ingenuo">
            <h4>Ingênuo: float sensor_ler(void)</h4>
            <ol>
              {n.steps.map((s, i) => (
                <li key={i} className="emb__mono">
                  {s}
                </li>
              ))}
            </ol>
            <p
              className={`lw__status ${n.hung || n.fooled ? 'lw__status--danger' : 'lw__status--ok'}`}
              data-resultado={n.hung ? 'travou' : n.fooled ? 'enganou' : 'ok'}
            >
              <span className="lw__status-dot" aria-hidden="true" />
              {n.hung
                ? 'O firmware trava aqui, e só o watchdog salva.'
                : `A aplicação recebe ${n.shown}${n.fooled ? ', e acredita.' : '.'}`}
            </p>
          </div>
          <div className="m40__card" data-driver="robusto">
            <h4>Robusto: sensor_status_t sensor_ler(sensor_t *s, leitura_t *out)</h4>
            <ol>
              {r.steps.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
            <p
              className={`lw__status ${r.status === 'OK' ? 'lw__status--ok' : 'lw__status--warn'}`}
              data-status={r.status}
            >
              <span className="lw__status-dot" aria-hidden="true" />
              {r.status === 'OK'
                ? `Status OK: ${r.shown}.`
                : `Status ${r.status}: a aplicação sabe que não há leitura e decide o que fazer.`}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
