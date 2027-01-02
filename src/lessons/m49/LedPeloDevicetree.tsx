/*
 * Lesson 49.2: make the external LED blink by editing only the devicetree
 * overlay (and one Kconfig line). main.c stays the same.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import {
  INICIAL,
  LIGACOES,
  OCUPADOS,
  PINOS,
  compilar,
  gerado,
  overlayText,
  type Build,
  type Config,
  type Nivel,
  type Pino,
} from './devicetree';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m49.css';

const MAIN = `static const struct gpio_dt_spec led =
    GPIO_DT_SPEC_GET(DT_ALIAS(led0), gpios);

bool ligado = false;
gpio_pin_configure_dt(&led, GPIO_OUTPUT_INACTIVE);
while (1) {
    gpio_pin_toggle_dt(&led);
    ligado = !ligado;
    printk("LED %s\\n", ligado ? "ON" : "OFF");
    k_msleep(500);
}`;

export default function LedPeloDevicetree() {
  const titleId = useId();
  const [c, setC] = useState<Config>(INICIAL);
  const [build, setBuild] = useState<Build | null>(null);

  function muda(p: Partial<Config>) {
    setC((x) => ({ ...x, ...p }));
    setBuild(null);
  }

  const externoPisca = build?.pisca === LIGACOES[17]!.nome && build.emFase;
  const estado = !build
    ? 'esperando'
    : !build.ok
      ? 'erro'
      : externoPisca && !build.conflito
        ? 'certo'
        : 'quase';

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Devicetree</p>
        <h3 className="lw__title" id={titleId}>
          Mude o pino do LED sem tocar no main.c
        </h3>
        <p className="lw__lead">
          A placa tem um LED verde no P0.13, aceso em nível baixo. Você ligou um LED vermelho na
          protoboard, do P0.17 para o GND, com resistor. Faça o vermelho piscar.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__check">
            <input
              type="checkbox"
              checked={c.usarOverlay}
              onChange={(e) => muda({ usarOverlay: e.target.checked })}
            />
            Criar o arquivo app.overlay
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={c.gpio}
              onChange={(e) => muda({ gpio: e.target.checked })}
            />
            <code>CONFIG_GPIO=y</code> no prj.conf
          </label>
        </div>
        {c.usarOverlay && (
          <div className="lw__controls lw__controls--cols">
            <label className="lw__field">
              <span className="lw__legend">Pino no overlay</span>
              <select
                value={c.pino}
                onChange={(e) => muda({ pino: Number(e.target.value) as Pino })}
              >
                {PINOS.map((p) => (
                  <option key={p} value={p}>
                    P0.{p}
                    {OCUPADOS[p] ? ' (em uso)' : ''}
                  </option>
                ))}
              </select>
            </label>
            <label className="lw__field">
              <span className="lw__legend">Polaridade</span>
              <select value={c.nivel} onChange={(e) => muda({ nivel: e.target.value as Nivel })}>
                <option value="GPIO_ACTIVE_HIGH">GPIO_ACTIVE_HIGH (acende em 1)</option>
                <option value="GPIO_ACTIVE_LOW">GPIO_ACTIVE_LOW (acende em 0)</option>
              </select>
            </label>
            <label className="lw__check">
              <input
                type="checkbox"
                checked={c.alias}
                onChange={(e) => muda({ alias: e.target.checked })}
              />
              Apontar o apelido led0 para o novo nó
            </label>
          </div>
        )}
        <CodeListing code={overlayText(c)} label="app.overlay" />
        <CodeListing code={MAIN} label="src/main.c (não muda)" />
        <button
          type="button"
          className="lw__btn lw__btn--primary"
          onClick={() => setBuild(compilar(c))}
        >
          west build e west flash
        </button>
        {build && (
          <>
            <div className="z49__leds" aria-label="LEDs da bancada">
              {[13, 17].map((p) => {
                const fio = LIGACOES[p as Pino]!;
                const on = build.ok && build.pino === p;
                return (
                  <p
                    key={p}
                    className={`emb__tile ${on ? (build.emFase ? 'emb__tile--ok' : 'emb__tile--warn') : ''}`}
                    data-led={p}
                    data-pisca={on ? 'sim' : 'nao'}
                  >
                    <span>
                      {fio.nome} (P0.{p})
                    </span>
                    <strong>{on ? (build.emFase ? 'pisca' : 'pisca invertido') : 'parado'}</strong>
                  </p>
                );
              })}
            </div>
            {build.ok && <CodeListing code={gerado(c)} label="Trecho de devicetree_generated.h" />}
          </>
        )}
        <p
          className={`lw__status ${estado === 'certo' ? 'lw__status--ok' : estado === 'erro' ? 'lw__status--danger' : estado === 'quase' ? 'lw__status--warn' : ''}`}
          aria-live="polite"
          data-resultado={estado}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {build ? build.mensagem : 'Monte o overlay e grave.'}
        </p>
      </div>
    </section>
  );
}
