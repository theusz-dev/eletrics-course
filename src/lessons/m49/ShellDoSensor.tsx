/*
 * Lesson 49.4: the Zephyr shell of a field sensor on the serial console.
 * Query devices and the sensor, raise the log level, save a setting and
 * reboot to see it survive. A checkbox pulls the sensor wire.
 */
import { useId, useRef, useState } from 'react';
import SerialTerminal from '../embarcados/SerialTerminal';
import { bootLines, executar, inicial, type Estado } from './shell';
import '../m00/widget.css';
import '../embarcados/embarcados.css';

export default function ShellDoSensor() {
  const titleId = useId();
  const [solto, setSolto] = useState(false);
  const [visto, setVisto] = useState<Estado>(() => inicial(true));
  const estado = useRef<Estado>(visto);

  function trocarFio(v: boolean) {
    setSolto(v);
    const novo = {
      ...inicial(!v),
      intervalo: estado.current.intervaloFlash,
      intervaloFlash: estado.current.intervaloFlash,
    };
    estado.current = novo;
    setVisto(novo);
  }

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Shell do Zephyr</p>
        <h3 className="lw__title" id={titleId}>
          Converse com o sensor pelo shell
        </h3>
        <p className="lw__lead">
          A placa roda um firmware Zephyr com shell na serial, um sensor de temperatura e umidade no
          I2C e o intervalo de medição guardado nas settings. Digite help para começar.
        </p>
      </div>
      <div className="lw__body">
        <label className="lw__check">
          <input type="checkbox" checked={solto} onChange={(e) => trocarFio(e.target.checked)} />
          Soltar o fio SDA do sensor e reiniciar
        </label>
        <SerialTerminal
          label="Console serial da placa"
          resetKey={solto ? 'solto' : 'ligado'}
          intro={bootLines(visto)}
          placeholder="help"
          onLine={(l) => {
            const r = executar(estado.current, l);
            estado.current = r.estado;
            setVisto(r.estado);
            return r.linhas;
          }}
        />
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Intervalo na RAM</span>
            <strong data-intervalo>{visto.intervalo} s</strong>
          </p>
          <p className="emb__tile">
            <span>Intervalo na flash (settings)</span>
            <strong data-intervalo-flash>{visto.intervaloFlash} s</strong>
          </p>
          <p className={`emb__tile ${visto.sensorLigado ? 'emb__tile--ok' : 'emb__tile--danger'}`}>
            <span>Sensor</span>
            <strong>{visto.sensorLigado ? 'pronto' : 'não responde'}</strong>
          </p>
          <p className="emb__tile">
            <span>Reinícios</span>
            <strong>{visto.boots - 1}</strong>
          </p>
        </div>
      </div>
    </section>
  );
}
