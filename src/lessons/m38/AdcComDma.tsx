/*
 * Lesson 38.8: the same ADC read three ways, and what each costs the core.
 * Also the sampling time a sensor's output impedance demands.
 */
import { useId, useState } from 'react';
import { formatNumber, formatSI } from '../m00/formato';
import { SAMPLE_CYCLES, adcLoad, minSampleCycles, settlingError, type AdcMode } from './adc';
import Palco from '../embarcados/Palco';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m38.css';

const MODES: readonly [AdcMode, string, string][] = [
  [
    'espera',
    'Núcleo esperando',
    'O núcleo dispara a conversão e fica num laço lendo a flag de fim (EOC). Enquanto isso, não faz mais nada.',
  ],
  [
    'interrupcao',
    'Uma interrupção por amostra',
    'A conversão termina e gera uma interrupção. A ISR guarda o valor. Entrar e sair da ISR custa dezenas de ciclos, a cada amostra.',
  ],
  [
    'dma',
    'DMA em buffer circular',
    'Um timer dispara o ADC e o DMA copia cada resultado para um buffer de 256 amostras, sem o núcleo. Uma interrupção só a cada meio buffer, para processar 128 de uma vez.',
  ],
];
const RATES = [1_000, 10_000, 50_000, 100_000, 250_000, 500_000, 1_000_000] as const;
const SOURCES = [100, 1_000, 10_000, 50_000] as const;

export default function AdcComDma({ poster }: { poster?: string }) {
  const titleId = useId();
  const rateId = useId();
  const cyclesId = useId();
  const srcId = useId();
  const [mode, setMode] = useState<AdcMode>('interrupcao');
  const [rateIdx, setRateIdx] = useState(4);
  const [cycles, setCycles] = useState<number>(15);
  const [src, setSrc] = useState<number>(10_000);
  const rate = RATES[rateIdx]!;
  const l = adcLoad(mode, rate, cycles);
  const err = settlingError(src, cycles);
  const need = minSampleCycles(src);
  const cpuPct = Math.min(100, l.cpu * 100);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">ADC e DMA</p>
        <h3 className="lw__title" id={titleId}>
          Quanto do processador custa ler o ADC
        </h3>
        <p className="lw__lead">
          Núcleo a 84 MHz, ADC de 12 bits a 21 MHz. Escolha como ler e quantas amostras por segundo,
          e veja o que sobra do processador para o resto do firmware.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="mcu-die"
          props={{
            focus: mode === 'dma' ? 'dma' : 'adc',
            flow: mode === 'dma' ? 'adc-dma' : 'adc-cpu',
          }}
          label="O caminho de cada amostra dentro do chip"
          description={
            mode === 'dma'
              ? 'Chip aberto: as amostras vão do ADC para a SRAM pelo DMA, sem passar pelo núcleo.'
              : 'Chip aberto: as amostras vão do ADC para o núcleo, e dele para a SRAM.'
          }
          poster={poster}
          caption={
            mode === 'dma'
              ? 'As amostras vão do ADC à SRAM pelo DMA. O núcleo fica livre.'
              : 'Cada amostra passa pelo núcleo antes de chegar à SRAM.'
          }
        />
        <div className="emb__tabs" role="group" aria-label="Como ler o ADC">
          {MODES.map(([m, label]) => (
            <button
              key={m}
              type="button"
              className="lw__btn"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="lw__note">{MODES.find((m) => m[0] === mode)![2]}</p>
        <label className="lw__range" htmlFor={rateId}>
          <span className="lw__range-head">
            <span>Amostras por segundo</span>
            <output className="emb__mono">{formatNumber(rate, 0)}</output>
          </span>
          <input
            id={rateId}
            type="range"
            min={0}
            max={RATES.length - 1}
            value={rateIdx}
            onChange={(e) => setRateIdx(Number(e.target.value))}
          />
        </label>
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field" htmlFor={cyclesId}>
            <span className="lw__legend">Tempo de amostragem</span>
            <select
              id={cyclesId}
              value={cycles}
              onChange={(e) => setCycles(Number(e.target.value))}
            >
              {SAMPLE_CYCLES.map((c) => (
                <option key={c} value={c}>
                  {c} ciclos
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field" htmlFor={srcId}>
            <span className="lw__legend">Impedância de saída do sensor</span>
            <select id={srcId} value={src} onChange={(e) => setSrc(Number(e.target.value))}>
              {SOURCES.map((s) => (
                <option key={s} value={s}>
                  {s >= 1000 ? `${formatNumber(s / 1000, 0)} kΩ` : `${s} Ω`}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="lw__legend">Processador ocupado com o ADC</p>
        <div
          className="emb__bar"
          role="img"
          aria-label={`${formatNumber(cpuPct, 1)} % do processador`}
        >
          <span
            className={l.cpu >= 0.7 ? 'emb__seg-danger' : 'emb__seg-a'}
            style={{ width: `${cpuPct}%` }}
          />
        </div>
        <div className="emb__tiles">
          <p
            className={`emb__tile ${l.lost ? 'emb__tile--danger' : l.cpu > 0.5 ? 'emb__tile--warn' : 'emb__tile--ok'}`}
          >
            <span>Processador no ADC</span>
            <strong data-cpu={l.cpu.toFixed(4)}>
              {l.cpu >= 1 ? 'mais de 100 %' : `${formatNumber(l.cpu * 100, 1)} %`}
            </strong>
          </p>
          <p className="emb__tile">
            <span>Interrupções por segundo</span>
            <strong>{formatNumber(l.irqPerSecond, 0)}</strong>
          </p>
          <p className="emb__tile">
            <span>Uma conversão</span>
            <strong>{formatSI(l.convTime, 's')}</strong>
          </p>
          <p className="emb__tile">
            <span>Taxa máxima do ADC</span>
            <strong>{formatNumber(l.maxRate / 1000, 0)} mil/s</strong>
          </p>
          <p className={`emb__tile ${err >= 0.5 ? 'emb__tile--danger' : 'emb__tile--ok'}`}>
            <span>Erro por amostragem curta</span>
            <strong data-erro={err >= 0.5 ? 'sim' : 'nao'}>
              {err >= 0.5 ? `${formatNumber(Math.min(err, 4096), 0)} LSB` : 'menos de meio LSB'}
            </strong>
          </p>
        </div>
        <p
          className={`lw__status ${l.lost ? 'lw__status--danger' : 'lw__status--ok'}`}
          aria-live="polite"
          data-perde={l.lost ? 'sim' : 'nao'}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {rate > l.maxRate
            ? 'O ADC não converte tão rápido com esse tempo de amostragem. Amostras se perdem (overrun).'
            : l.cpu >= 1
              ? 'O processador não dá conta: amostras se perdem e o resto do firmware para.'
              : `Sobram ${formatNumber(100 - l.cpu * 100, 1)} % do processador para o resto do firmware.`}
        </p>
        <p className="lw__note">
          Com {src >= 1000 ? `${formatNumber(src / 1000, 0)} kΩ` : `${src} Ω`} de impedância, o
          capacitor de amostragem precisa de pelo menos {need} ciclos para carregar até meio LSB da
          tensão real.
        </p>
      </div>
    </section>
  );
}
