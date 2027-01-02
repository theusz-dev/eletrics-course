/*
 * Lesson 39.3: a board that does not start because of a boot pin. ESP32: pick
 * what is connected to GPIO0, GPIO12 and GPIO15, press EN and read the boot
 * log. STM32: pick the BOOT0 resistor and press reset a few times. Model in
 * boot.ts.
 */
import { useId, useState } from 'react';
import {
  bootEsp32,
  bootStm32,
  type Boot0,
  type Esp32Straps,
  type Gpio0,
  type Gpio12,
  type Gpio15,
} from './boot';
import LogSerial from './LogSerial';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m39.css';

const G0: [Gpio0, string][] = [
  ['solto', 'Nada ligado (pull-up interno)'],
  ['botao', 'Botão BOOT apertado durante o reset'],
];
const G12: [Gpio12, string][] = [
  ['solto', 'Nada ligado (pull-down interno)'],
  ['pullup', 'Sensor com pull-up de 10 kΩ para 3,3 V'],
];
const G15: [Gpio15, string][] = [
  ['solto', 'Nada ligado (pull-up interno)'],
  ['terra', 'Botão que liga ao terra, apertado'],
];
const B0: [Boot0, string][] = [
  ['pulldown', '10 kΩ para o terra'],
  ['solto', 'Sem resistor (solto)'],
  ['pullup', '10 kΩ para 3,3 V'],
];

export default function PinoDeBoot() {
  const id = useId();
  const [chip, setChip] = useState<'esp32' | 'stm32'>('esp32');
  const [straps, setStraps] = useState<Esp32Straps>({
    gpio0: 'solto',
    gpio12: 'pullup',
    gpio15: 'solto',
  });
  const [esp, setEsp] = useState(() => bootEsp32(straps));
  const [boot0, setBoot0] = useState<Boot0>('solto');
  const [resets, setResets] = useState<number[]>([]);

  const set = <K extends keyof Esp32Straps>(k: K, v: Esp32Straps[K]) =>
    setStraps((s) => ({ ...s, [k]: v }));

  const stm = resets.map((n) => bootStm32(boot0, n));
  const ultimo = stm.at(-1);

  return (
    <section className="lw not-prose" aria-labelledby={`${id}-t`}>
      <div className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 className="lw__title" id={`${id}-t`}>
          A placa que não inicia
        </h3>
        <p className="lw__lead">
          Alguns pinos são lidos uma única vez, no instante do reset, e decidem o que o chip faz. O
          que estiver ligado a eles naquele instante manda.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tabs" role="group" aria-label="Chip">
          <button
            type="button"
            className="lw__btn"
            aria-pressed={chip === 'esp32'}
            onClick={() => setChip('esp32')}
          >
            ESP32
          </button>
          <button
            type="button"
            className="lw__btn"
            aria-pressed={chip === 'stm32'}
            onClick={() => setChip('stm32')}
          >
            STM32 (BOOT0)
          </button>
        </div>

        {chip === 'esp32' ? (
          <>
            <div className="lw__controls lw__controls--cols">
              <label className="lw__field">
                <span className="lw__legend">GPIO0</span>
                <select
                  value={straps.gpio0}
                  onChange={(e) => set('gpio0', e.target.value as Gpio0)}
                >
                  {G0.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
              <label className="lw__field">
                <span className="lw__legend">GPIO12</span>
                <select
                  value={straps.gpio12}
                  onChange={(e) => set('gpio12', e.target.value as Gpio12)}
                >
                  {G12.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
              <label className="lw__field">
                <span className="lw__legend">GPIO15</span>
                <select
                  value={straps.gpio15}
                  onChange={(e) => set('gpio15', e.target.value as Gpio15)}
                >
                  {G15.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <button
              type="button"
              className="lw__btn lw__btn--primary"
              onClick={() => setEsp(bootEsp32(straps))}
            >
              Apertar EN (reset)
            </button>
            <p
              className={`lw__status ${esp.roda ? 'lw__status--ok' : 'lw__status--danger'}`}
              aria-live="polite"
              data-modo={esp.modo}
            >
              <span className="lw__status-dot" aria-hidden="true" />
              {esp.modo === 'normal' && 'Boot normal: o chip leu a flash e o seu programa rodou.'}
              {esp.modo === 'silencioso' &&
                'O programa roda, mas o log da ROM sumiu: quem procura a mensagem de boot acha que a placa morreu.'}
              {esp.modo === 'gravacao' &&
                'Modo de gravação: o chip espera o programa novo pela serial e não roda o firmware.'}
              {esp.modo === 'erro-flash' &&
                'O GPIO12 em 1 mudou a tensão da flash para 1,8 V. A flash de 3,3 V não responde e o chip reinicia em laço.'}
            </p>
            <LogSerial lines={esp.log} label="Serial do ESP32 a 115.200 bit/s" />
          </>
        ) : (
          <>
            <fieldset className="lw__group">
              <legend className="lw__legend">Resistor no BOOT0</legend>
              <div className="lw__choices">
                {B0.map(([v, l]) => (
                  <label key={v} className="lw__choice">
                    <input
                      type="radio"
                      name={`${id}-b0`}
                      checked={boot0 === v}
                      onChange={() => {
                        setBoot0(v);
                        setResets([]);
                      }}
                    />
                    {l}
                  </label>
                ))}
              </div>
            </fieldset>
            <button
              type="button"
              className="lw__btn lw__btn--primary"
              onClick={() => setResets((r) => [...r, r.length])}
            >
              Apertar RESET
            </button>
            {ultimo && (
              <p
                className={`lw__status ${ultimo.destino === 'flash' ? 'lw__status--ok' : 'lw__status--danger'}`}
                aria-live="polite"
                data-boot={ultimo.destino}
              >
                <span className="lw__status-dot" aria-hidden="true" />
                {ultimo.texto}
              </p>
            )}
            <div className="emb__tiles">
              <p className="emb__tile emb__tile--ok">
                <span>Resets que rodaram o firmware</span>
                <strong data-rodou>{stm.filter((s) => s.destino === 'flash').length}</strong>
              </p>
              <p className="emb__tile emb__tile--danger">
                <span>Resets que caíram no bootloader</span>
                <strong data-bootloader>
                  {stm.filter((s) => s.destino === 'bootloader').length}
                </strong>
              </p>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
