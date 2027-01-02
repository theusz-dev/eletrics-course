/*
 * Lesson 38.4: the clock tree with its dividers and limits. Change the
 * source, the PLL and the bus prescalers and see every frequency downstream.
 */
import { useId, useState } from 'react';
import {
  AHB_DIVS,
  APB_DIVS,
  DEFAULT_CLOCK,
  MAX_CLOCK,
  clockOk,
  computeClock,
  mhz,
  type ClockConfig,
} from './clock';
import DiagramaClock from './DiagramaClock';
import Palco from '../embarcados/Palco';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m38.css';

const M_VALUES = [1, 2, 4, 8, 16] as const;
const P_VALUES = [2, 4, 6, 8] as const;

function Select<T extends string | number>({
  label,
  value,
  values,
  show,
  onChange,
}: {
  label: string;
  value: T;
  values: readonly T[];
  show?: (v: T) => string;
  onChange: (v: T) => void;
}) {
  const id = useId();
  return (
    <label className="lw__field" htmlFor={id}>
      <span className="lw__legend">{label}</span>
      <select
        id={id}
        value={String(value)}
        onChange={(e) => {
          const raw = e.target.value;
          const v = values.find((x) => String(x) === raw)!;
          onChange(v);
        }}
      >
        {values.map((v) => (
          <option key={String(v)} value={String(v)}>
            {show ? show(v) : String(v)}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function ArvoreDeClock({ poster }: { poster?: string }) {
  const titleId = useId();
  const nId = useId();
  const [c, setC] = useState<ClockConfig>(DEFAULT_CLOCK);
  const r = computeClock(c);
  const ok = clockOk(r);
  const set = (patch: Partial<ClockConfig>) => setC((x) => ({ ...x, ...patch }));
  const usesPll = c.sys === 'pll';

  const fromCrystal = c.sys === 'hse' || (usesPll && c.pllSource === 'hse');
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Clock</p>
        <h3 className="lw__title" id={titleId}>
          A árvore de clock da placa de estudo
        </h3>
        <p className="lw__lead">
          O chip acorda no oscilador interno de 16 MHz. Leve-o a 168 MHz com o cristal de 8 MHz e o
          PLL sem passar de nenhum limite do manual.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="cortex-board"
          props={{ focus: fromCrystal ? 'clock' : 'mcu', power: true }}
          label="De onde vem o clock na placa de estudo"
          description={
            fromCrystal
              ? 'Placa de estudo com o cristal de 8 MHz em destaque, ao lado do microcontrolador.'
              : 'Placa de estudo com o microcontrolador em destaque: o oscilador interno fica dentro dele.'
          }
          poster={poster}
          height={340}
          caption={
            fromCrystal
              ? 'O clock nasce no cristal de 8 MHz, a lata de metal ao lado do chip.'
              : 'O clock nasce dentro do próprio chip, no oscilador RC de 16 MHz. O cristal está parado.'
          }
        />
        <div className="emb__tabs" role="group" aria-label="Configurações prontas">
          <button type="button" className="lw__btn" onClick={() => setC(DEFAULT_CLOCK)}>
            Como sai do reset
          </button>
          <button type="button" className="lw__btn" onClick={() => setC(MAX_CLOCK)}>
            168 MHz com cristal
          </button>
        </div>
        <div className="lw__controls lw__controls--cols">
          <Select
            label="Relógio do sistema (SYSCLK)"
            value={c.sys}
            values={['hsi', 'hse', 'pll'] as const}
            show={(v) =>
              v === 'hsi'
                ? 'HSI: oscilador interno, 16 MHz'
                : v === 'hse'
                  ? 'HSE: cristal, 8 MHz'
                  : 'PLL'
            }
            onChange={(sys) => set({ sys })}
          />
          <Select
            label="Entrada do PLL"
            value={c.pllSource}
            values={['hsi', 'hse'] as const}
            show={(v) => (v === 'hsi' ? 'HSI (16 MHz)' : 'HSE (8 MHz)')}
            onChange={(pllSource) => set({ pllSource })}
          />
          <Select label="Divisor M" value={c.m} values={M_VALUES} onChange={(m) => set({ m })} />
          <Select label="Divisor P" value={c.p} values={P_VALUES} onChange={(p) => set({ p })} />
        </div>
        <label className="lw__range" htmlFor={nId}>
          <span className="lw__range-head">
            <span>Multiplicador N</span>
            <output className="emb__mono">{c.n}</output>
          </span>
          <input
            id={nId}
            type="range"
            min={50}
            max={432}
            value={c.n}
            onChange={(e) => set({ n: Number(e.target.value) })}
          />
        </label>
        <div className="lw__controls lw__controls--cols">
          <Select
            label="Divisor do AHB"
            value={c.ahb}
            values={AHB_DIVS}
            onChange={(ahb) => set({ ahb })}
          />
          <Select
            label="Divisor do APB1"
            value={c.apb1}
            values={APB_DIVS}
            onChange={(apb1) => set({ apb1 })}
          />
          <Select
            label="Divisor do APB2"
            value={c.apb2}
            values={APB_DIVS}
            onChange={(apb2) => set({ apb2 })}
          />
        </div>
        <DiagramaClock c={c} r={r} />
        <div className="emb__tiles">
          <p
            className={`emb__tile ${usesPll && r.warnings.some((w) => w.id === 'vco-in') ? 'emb__tile--danger' : ''}`}
          >
            <span>Entrada do PLL (1 a 2 MHz)</span>
            <strong>{usesPll ? mhz(r.vcoIn) : 'PLL desligado'}</strong>
          </p>
          <p
            className={`emb__tile ${usesPll && r.warnings.some((w) => w.id === 'vco-out') ? 'emb__tile--danger' : ''}`}
          >
            <span>VCO (100 a 432 MHz)</span>
            <strong>{usesPll ? mhz(r.vcoOut) : 'PLL desligado'}</strong>
          </p>
          <p
            className={`emb__tile ${r.warnings.some((w) => w.id === 'sys') ? 'emb__tile--danger' : ''}`}
          >
            <span>SYSCLK (até 168 MHz)</span>
            <strong data-sysclk={r.sysclk}>{mhz(r.sysclk)}</strong>
          </p>
          <p className="emb__tile">
            <span>HCLK: núcleo, memória, DMA</span>
            <strong>{mhz(r.hclk)}</strong>
          </p>
          <p
            className={`emb__tile ${r.warnings.some((w) => w.id === 'apb1') ? 'emb__tile--danger' : ''}`}
          >
            <span>APB1 (até 42 MHz)</span>
            <strong data-apb1={r.pclk1}>{mhz(r.pclk1)}</strong>
          </p>
          <p
            className={`emb__tile ${r.warnings.some((w) => w.id === 'apb2') ? 'emb__tile--danger' : ''}`}
          >
            <span>APB2 (até 84 MHz)</span>
            <strong>{mhz(r.pclk2)}</strong>
          </p>
          <p className="emb__tile">
            <span>Timers do APB1</span>
            <strong>{mhz(r.tim1)}</strong>
          </p>
          <p className="emb__tile">
            <span>Espera da flash</span>
            <strong>
              {r.waitStates} {r.waitStates === 1 ? 'ciclo' : 'ciclos'}
            </strong>
          </p>
        </div>
        <p
          className={`lw__status ${ok ? 'lw__status--ok' : 'lw__status--danger'}`}
          aria-live="polite"
          data-ok={ok ? 'sim' : 'nao'}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {ok
            ? r.waitStates === 0
              ? `Tudo dentro dos limites. A ${mhz(r.hclk)}, a flash responde sem nenhum ciclo de espera.`
              : `Tudo dentro dos limites. Antes de trocar para ${mhz(r.hclk)}, o firmware tem de programar ${r.waitStates} ciclo${r.waitStates === 1 ? '' : 's'} de espera na flash, ou o núcleo lê instruções mais rápido do que ela responde.`
            : 'Há frequências fora do limite. O chip pode até funcionar na bancada e falhar no calor, no frio ou em outro exemplar.'}
        </p>
        {r.warnings.length > 0 && (
          <ul className="lw__note" data-avisos={r.warnings.map((w) => w.id).join(' ')}>
            {r.warnings.map((w) => (
              <li key={w.id}>{w.text}</li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
