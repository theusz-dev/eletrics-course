/*
 * Lesson 47.7: a shell on the gateway, logged in as a normal user. Light the
 * LED with libgpiod, read the button and the I2C temperature sensor, and fix
 * the permissions on the way.
 */
import { useId, useState } from 'react';
import Palco from '../embarcados/Palco';
import SerialTerminal, { type TermLine } from '../embarcados/SerialTerminal';
import { comando, INICIAL, type Estado } from './perifericos';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m47.css';

export default function TerminalPerifericos({ poster }: { poster?: string }) {
  const titleId = useId();
  const [s, setS] = useState<Estado>(INICIAL);
  const [k, setK] = useState(0);

  function onLine(line: string): TermLine[] {
    const r = comando(line, s);
    setS({ ...r.estado, botao: s.botao });
    return r.linhas;
  }

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">GPIO e I2C pelo Linux</p>
        <h3 className="lw__title" id={titleId}>
          Acenda o LED e leia o sensor pelo terminal
        </h3>
        <p className="lw__lead">
          Você entrou como o usuário sensor, que é quem vai rodar a aplicação. Faça o LED da linha
          17 acender, leia o botão da linha 27 e a temperatura do sensor em 0x48. Digite ajuda.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="linux-bench"
          props={{ led: s.led, button: s.botao, activity: false }}
          label="O gateway e os periféricos"
          description={`Placa Linux ligada a uma protoboard com um LED ${s.led ? 'aceso' : 'apagado'}, um botão ${s.botao ? 'apertado' : 'solto'} e um sensor de temperatura I2C.`}
          poster={poster}
          caption="Linha 17 (pino 11) no fio verde, linha 27 (pino 13) no laranja, SDA no azul e SCL no amarelo."
        />
        <div className="lw__controls lw__controls--cols">
          <p className="lw__note" data-led={s.led ? 'aceso' : 'apagado'}>
            <span className="m47__led" data-aceso={s.led ? '' : undefined} aria-hidden="true" />
            LED_STATUS (linha 17): {s.led ? 'aceso' : 'apagado'}
          </p>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={s.botao}
              onChange={(e) => setS({ ...s, botao: e.target.checked })}
            />
            Segurar o botão (linha 27)
          </label>
        </div>
        <SerialTerminal
          label="Terminal SSH do gateway, usuário sensor"
          resetKey={String(k)}
          onLine={onLine}
          intro={[{ kind: 'sys', text: 'sensor@gateway:~$ (digite ajuda)' }]}
          placeholder="Ex.: i2cdetect -y 1"
        />
        <button
          type="button"
          className="lw__btn"
          onClick={() => {
            setS(INICIAL);
            setK((x) => x + 1);
          }}
        >
          Começar de novo
        </button>
      </div>
    </section>
  );
}
