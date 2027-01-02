/**
 * Lesson 40.3: an I2C register read, a missing device, a bus stuck low and
 * the rise time that the pull-up and the bus capacitance set.
 */
import { I2C_Q, i2cReadRegister, i2cSamples, type Capture } from '../embarcados/logica';

export const SENSOR_ADDR = 0x44;
export const REG = 0x0f;
export const DATA = [0x66, 0x9a] as const;

export type I2cCase = 'leitura' | 'endereco-errado' | 'deslocado';

export function i2cCapture(c: I2cCase): Capture {
  const addr = c === 'leitura' ? SENSOR_ADDR : c === 'deslocado' ? SENSOR_ADDR << 1 : 0x45;
  const present = c === 'leitura';
  const s = i2cSamples(i2cReadRegister(addr & 0x7f, REG, DATA, present));
  // At 100 kHz a bit lasts 10 µs and takes 4 × I2C_Q samples.
  return {
    traces: [
      { name: 'SCL', samples: s.scl },
      { name: 'SDA', samples: s.sda },
    ],
    annotations: s.annotations,
    dt: 10e-6 / (4 * I2C_Q),
  };
}

export const MODES = [
  { id: 'padrao', label: 'Padrão (100 kHz)', freq: 100e3, maxRise: 1000e-9 },
  { id: 'rapido', label: 'Rápido (400 kHz)', freq: 400e3, maxRise: 300e-9 },
  { id: 'rapido-mais', label: 'Rápido plus (1 MHz)', freq: 1e6, maxRise: 120e-9 },
] as const;

export type ModeId = (typeof MODES)[number]['id'];

/** Time from 30 % to 70 % of VDD on an RC rise: t = R·C·ln(0,7/0,3) ≈ 0,847·R·C. */
export function riseTime(r: number, c: number): number {
  return r * c * Math.log(0.7 / 0.3);
}

/** The smallest pull-up that keeps the 3 mA sink limit at 0,4 V: (VDD − 0,4) / 3 mA. */
export function minPullUp(vdd = 3.3, sink = 3e-3, vol = 0.4): number {
  return (vdd - vol) / sink;
}

export function maxPullUp(mode: ModeId, c: number): number {
  const m = MODES.find((x) => x.id === mode)!;
  return m.maxRise / (c * Math.log(0.7 / 0.3));
}

export interface PullUpCheck {
  rise: number;
  ok: boolean;
  tooStrong: boolean;
  tooWeak: boolean;
}

export function checkPullUp(mode: ModeId, r: number, c: number): PullUpCheck {
  const m = MODES.find((x) => x.id === mode)!;
  const rise = riseTime(r, c);
  const tooWeak = rise > m.maxRise;
  const tooStrong = r < minPullUp();
  return { rise, ok: !tooWeak && !tooStrong, tooWeak, tooStrong };
}

/** SVG path of one SCL period with RC rise, normalized to width × height. */
export function edgePath(
  r: number,
  c: number,
  freq: number,
  width: number,
  height: number,
): string {
  const period = 1 / freq;
  const tau = r * c;
  const steps = 120;
  let d = '';
  for (let k = 0; k <= steps; k++) {
    const t = (k / steps) * period * 2;
    const inPeriod = t % period;
    const high = inPeriod >= period / 2;
    let v: number;
    if (high) v = 1 - Math.exp(-(inPeriod - period / 2) / tau);
    else v = 0;
    if (!high && t >= period) {
      // the falling edge is fast: the output transistor pulls down hard
      v = 0;
    }
    const x = (k / steps) * width;
    const y = height - 4 - v * (height - 8);
    d += k === 0 ? `M${x.toFixed(1)} ${y.toFixed(1)}` : ` L${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}

/**
 * Bus recovery: a device reset in the middle of sending a byte can hold SDA
 * low forever. The master toggles SCL up to nine times until the device
 * releases SDA, then sends a stop. Returns the clocks needed.
 */
export function recoveryClocks(bitsLeft: number): number {
  return Math.min(9, Math.max(1, bitsLeft));
}
