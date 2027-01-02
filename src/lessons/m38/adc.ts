/**
 * Lesson 38.8: a 12-bit ADC read three ways (the core waiting on each
 * conversion, one interrupt per sample, DMA filling a circular buffer) and
 * how much of the processor each way costs. Also the sampling time a source
 * impedance needs.
 */

export const FCPU = 84e6;
export const FADC = 21e6;
export const ADC_BITS = 12;
export const SAMPLE_CYCLES = [3, 15, 28, 56, 84, 112, 144, 480] as const;
export const R_ADC = 6_000;
export const C_ADC = 4e-12;

export type AdcMode = 'espera' | 'interrupcao' | 'dma';

export interface AdcLoad {
  convTime: number;
  maxRate: number;
  /** Share of the core spent on acquisition, 0 to 1+ (above 1 means samples lost). */
  cpu: number;
  lost: boolean;
  irqPerSecond: number;
}

/** Cycles spent entering, running and leaving a short ISR that stores one sample. */
export const ISR_CYCLES = 70;
/** Cycles per sample when a block handler processes a half buffer. */
export const BLOCK_CYCLES_PER_SAMPLE = 6;

export function convTime(sampleCycles: number): number {
  return (sampleCycles + ADC_BITS) / FADC;
}

export function adcLoad(mode: AdcMode, rate: number, sampleCycles: number, buffer = 256): AdcLoad {
  const t = convTime(sampleCycles);
  const maxRate = 1 / t;
  let cpu: number;
  let irq: number;
  if (mode === 'espera') {
    // The core starts the conversion, spins on EOC and stores the result.
    cpu = rate * (t + 20 / FCPU);
    irq = 0;
  } else if (mode === 'interrupcao') {
    cpu = (rate * ISR_CYCLES) / FCPU;
    irq = rate;
  } else {
    irq = rate / (buffer / 2);
    cpu = (irq * (ISR_CYCLES + (buffer / 2) * BLOCK_CYCLES_PER_SAMPLE)) / FCPU;
  }
  const lost = rate > maxRate || cpu >= 1;
  return { convTime: t, maxRate, cpu, lost, irqPerSecond: irq };
}

/** Error, in LSB, left on the sampling capacitor after `sampleCycles` with a source of `rSource` ohms. */
export function settlingError(rSource: number, sampleCycles: number): number {
  const tau = (rSource + R_ADC) * C_ADC;
  const t = sampleCycles / FADC;
  return 2 ** ADC_BITS * Math.exp(-t / tau);
}

/** The shortest listed sampling time that settles to half an LSB. */
export function minSampleCycles(rSource: number): number {
  return (
    SAMPLE_CYCLES.find((c) => settlingError(rSource, c) < 0.5) ??
    SAMPLE_CYCLES[SAMPLE_CYCLES.length - 1]!
  );
}
