/**
 * Lesson 32.8: fitting the model in the chip and on a battery. Int8
 * quantization of a list of weights (symmetric, one scale for the whole
 * tensor, as TensorFlow Lite for Microcontrollers does per tensor), the size
 * of the model, and the life of a battery for a device that sleeps, wakes,
 * runs the model and goes back to sleep. Currents are typical of an ESP32
 * class board, as the lesson says.
 */

export function quantize(weights: number[]) {
  const max = Math.max(...weights.map(Math.abs)) || 1;
  const scale = max / 127;
  const q = weights.map((w) => Math.round(w / scale));
  const back = q.map((v) => v * scale);
  const maxError = Math.max(...weights.map((w, i) => Math.abs(w - back[i]!)));
  return { scale, q, back, maxError };
}

/** Example weights of one neuron (a real trained layer looks like this: small, both signs). */
export const SAMPLE_WEIGHTS = [0.82, -0.31, 0.057, -1.14, 0.44, 0.003, -0.67, 0.25];

export const modelBytes = (params: number, bits: 8 | 32) => (params * bits) / 8;

export interface PowerProfile {
  /** Battery capacity (mAh). */
  capacity: number;
  /** Current in deep sleep (A). */
  sleep: number;
  /** Current while awake and computing (A). */
  active: number;
  /** Time awake per wake-up: start, read the sensor, run the model (s). */
  awake: number;
  /** Interval between wake-ups (s). */
  interval: number;
  /** Wi-Fi: current (A), seconds per send and sends per day. */
  wifi: { current: number; seconds: number; perDay: number };
}

export const TYPICAL: PowerProfile = {
  capacity: 2000,
  sleep: 10e-6,
  active: 45e-3,
  awake: 0.05,
  interval: 60,
  wifi: { current: 120e-3, seconds: 1.5, perDay: 5 },
};

/** Average current (A) and battery life (days); self-discharge left out. */
export function batteryLife(p: PowerProfile) {
  const day = 86_400;
  const charge =
    p.sleep * day +
    (p.active - p.sleep) * p.awake * (day / p.interval) +
    (p.wifi.current - p.sleep) * p.wifi.seconds * p.wifi.perDay;
  const average = charge / day;
  const days = p.capacity / 1000 / average / 24;
  return { average, days };
}
