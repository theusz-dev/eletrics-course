/**
 * "Ouvir" of a simulation: runs the circuit offline at an audio rate and turns
 * the current of its loudspeaker into the sound pressure at 1 m, with a few
 * measurements of the same stretch. Pure computation; ./worker.ts runs it off
 * the page's thread.
 */
import type { CircuitDoc, ParamValue } from '../../engine/contract';
import { Simulator } from '../../engine/analysis/simulator';
import { CLIP_SECONDS } from '../../engine/models/audio-clips';
import { pressureFromCurrent, speakerSpec, splOf } from '../../engine/models/loudspeaker';

export const LISTEN_RATE = 32000;
/** Time before recording, for coupling capacitors and the cone to settle (s). */
const SETTLE = 0.3;
/** Length of a steady tone: it loops, so it only needs whole periods (s). */
const TONE_SECONDS = 1;
/** Samples read from the simulator at a time (its sample buffer is limited). */
const CHUNK = 1000;
const HARMONICS = 10;

export type Params = Record<string, Record<string, ParamValue>>;

export interface Listening {
  /** Sound pressure at 1 m (Pa) at LISTEN_RATE; loops without a click. */
  pressure: Float32Array;
  /** Sound level of the stretch (dB SPL at 1 m). */
  spl: number;
  /** Average power into the loudspeaker (W). */
  speakerWatts: number;
  /** Average power the DC supplies deliver (W); 0 when the circuit has none. */
  supplyWatts: number;
  /** Harmonic distortion of the loudspeaker voltage (0–1); only for a pure tone. */
  distortion?: number;
  /** Pitch of the sound (Hz), when the circuit makes it itself (an oscillator). */
  frequency?: number;
}

/** Pitch from the rising zero crossings (with a little hysteresis); undefined without them. */
export function pitchOf(v: ArrayLike<number>, rate: number): number | undefined {
  let peak = 0;
  for (let k = 0; k < v.length; k++) peak = Math.max(peak, Math.abs(v[k]!));
  if (peak === 0) return undefined;
  let armed = false;
  let first = -1;
  let last = -1;
  let cycles = 0;
  for (let k = 0; k < v.length; k++) {
    if (v[k]! < -0.2 * peak) armed = true;
    else if (armed && v[k]! > 0.2 * peak) {
      armed = false;
      if (first < 0) first = k;
      else cycles++;
      last = k;
    }
  }
  return cycles > 0 ? (cycles * rate) / (last - first) : undefined;
}

/** Total harmonic distortion of whole periods of a tone sampled at `rate`. */
export function harmonicDistortion(v: ArrayLike<number>, frequency: number, rate: number): number {
  const amplitude = (f: number) => {
    let re = 0;
    let im = 0;
    for (let k = 0; k < v.length; k++) {
      const phase = (2 * Math.PI * f * k) / rate;
      re += v[k]! * Math.cos(phase);
      im += v[k]! * Math.sin(phase);
    }
    return Math.hypot(re, im);
  };
  const fundamental = amplitude(frequency);
  if (fundamental === 0) return 0;
  let sum = 0;
  for (let h = 2; h <= HARMONICS && h * frequency < rate / 2; h++)
    sum += amplitude(h * frequency) ** 2;
  return Math.sqrt(sum) / fundamental;
}

export function renderListening(doc: CircuitDoc, params: Params): Listening {
  const speaker = doc.elements.find((el) => el.type === 'loudspeaker');
  if (!speaker) throw new Error('O circuito não tem alto-falante.');
  const source = doc.elements.find(
    (el) => el.type === 'audio-source' || el.type === 'electret-mic',
  );
  const supplies = doc.elements.filter((el) => el.type === 'dc-voltage' || el.type === 'battery');
  const elements = doc.elements.map((el) =>
    el.type === 'wire' ? el : { ...el, params: { ...el.params, ...params[el.id] } },
  );
  const sim = new Simulator({
    ...doc,
    elements,
    analysis: { kind: 'transient', dt: 1 / LISTEN_RATE },
    probes: [
      { id: 'iOut', kind: 'current', element: speaker.id },
      { id: 'pOut', kind: 'power', element: speaker.id },
      ...supplies.map((el) => ({ id: `p_${el.id}`, kind: 'power' as const, element: el.id })),
    ],
    goals: [],
  });

  const sourceParams = source ? { ...source.params, ...params[source.id] } : {};
  const tone = source !== undefined && (sourceParams.signal ?? 'tom') === 'tom';
  const frequency = Number(sourceParams.frequency ?? 440);
  // A tone records whole periods; a clip records exactly one repetition; a
  // circuit with no source makes its own sound, recorded for a fixed time.
  const count = tone
    ? Math.round((Math.max(1, Math.round(TONE_SECONDS * frequency)) / frequency) * LISTEN_RATE)
    : Math.round((source ? CLIP_SECONDS : TONE_SECONDS) * LISTEN_RATE);

  sim.refresh();
  // An oscillator also needs time to start.
  const settle = source ? SETTLE : 4 * SETTLE;
  for (let k = 0; k < settle * LISTEN_RATE; k++) {
    sim.step();
    if (k % CHUNK === 0) sim.clearSamples();
  }
  sim.clearSamples();

  const current = new Float32Array(count);
  const power = new Float32Array(count);
  let supplySum = 0;
  let filled = 0;
  for (let k = 0; k < count; k++) {
    sim.step();
    if ((k + 1) % CHUNK !== 0 && k !== count - 1) continue;
    const samples = sim.frame().samples!;
    const n = samples.values.iOut!.length;
    current.set(samples.values.iOut!, filled);
    power.set(samples.values.pOut!, filled);
    for (const el of supplies) for (const p of samples.values[`p_${el.id}`]!) supplySum += p;
    filled += n;
  }

  const full = { ...speaker.params, ...params[speaker.id] };
  const spec = speakerSpec(Number(full.impedance ?? 8), Number(full.resonance ?? 90));
  const pressure = pressureFromCurrent(current, 1 / LISTEN_RATE, spec);
  // The cone starts from rest in the render: run it once over the end of the loop first.
  const lead = Math.min(count, Math.round(0.2 * LISTEN_RATE));
  const warm = new Float32Array(lead + count);
  warm.set(current.subarray(count - lead));
  warm.set(current, lead);
  pressure.set(pressureFromCurrent(warm, 1 / LISTEN_RATE, spec).subarray(lead));

  // A free-running sound does not end where it began: fade the ends so the loop does not click.
  if (!source) {
    const ramp = Math.round(0.005 * LISTEN_RATE);
    for (let k = 0; k < ramp; k++) {
      pressure[k]! *= k / ramp;
      pressure[count - 1 - k]! *= k / ramp;
    }
  }

  let square = 0;
  let watts = 0;
  for (let k = 0; k < count; k++) {
    square += pressure[k]! ** 2;
    watts += power[k]!;
  }
  // The coil's voltage, back-EMF included, is the instantaneous power over the current.
  const voltage = tone
    ? Array.from(current, (i, k) => (Math.abs(i) > 1e-9 ? power[k]! / i : 0))
    : undefined;
  // The mean is removed: a single-supply oscillator sits on a DC level.
  const mean = source ? 0 : current.reduce((a, b) => a + b, 0) / count;
  return {
    frequency: source
      ? undefined
      : pitchOf(
          current.map((i) => i - mean),
          LISTEN_RATE,
        ),
    pressure,
    spl: splOf(Math.sqrt(square / count)),
    speakerWatts: watts / count,
    supplyWatts: supplySum / count,
    // With next to nothing coming out, a percentage of it would mean nothing.
    distortion:
      voltage && watts / count > 1e-6
        ? harmonicDistortion(voltage, frequency, LISTEN_RATE)
        : undefined,
  };
}
