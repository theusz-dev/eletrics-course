/*
 * The simulated devices and machines wired to the PLC: what each input button
 * or sensor reads and what the outputs do. Pure; time comes in as `dtMs`.
 */
import type { Bits } from './program';

/**
 * `botao-na` / `botao-nf`: momentary push buttons (held).
 * `chave`: stays where it is put. `chave-nf`: an NF contact that opens when
 * acted on (thermal relay). `sensor`: written by the machine itself.
 */
export type InputKind = 'botao-na' | 'botao-nf' | 'chave' | 'chave-nf' | 'sensor';

export interface InputDef {
  tag: string;
  label: string;
  kind: InputKind;
}

export interface OutputDef {
  tag: string;
  label: string;
  icon: 'lampada' | 'motor' | 'sirene' | 'falha';
}

export interface MachineState {
  /** Belt travel in millimetres. */
  travel: number;
  /** Boxes that already left the belt. */
  delivered: number;
  /** Motor shaft angle in degrees. */
  angle: number;
}

export interface MachineDef {
  id: 'bancada' | 'motor' | 'alarme' | 'esteira';
  inputs: InputDef[];
  outputs: OutputDef[];
}

export const BOX_PITCH_MM = 300;
export const BELT_MM_PER_S = 150;

export const MACHINES: Record<MachineDef['id'], MachineDef> = {
  bancada: {
    id: 'bancada',
    inputs: [
      { tag: 'I0', label: 'S1', kind: 'botao-na' },
      { tag: 'I1', label: 'S2', kind: 'chave' },
      { tag: 'I2', label: 'S3', kind: 'chave' },
      { tag: 'I3', label: 'S4', kind: 'chave' },
    ],
    outputs: [
      { tag: 'Q0', label: 'H1', icon: 'lampada' },
      { tag: 'Q1', label: 'H2', icon: 'lampada' },
      { tag: 'Q2', label: 'H3', icon: 'lampada' },
      { tag: 'Q3', label: 'H4', icon: 'lampada' },
    ],
  },
  motor: {
    id: 'motor',
    inputs: [
      { tag: 'I0', label: 'B1 liga', kind: 'botao-na' },
      { tag: 'I1', label: 'B0 desliga', kind: 'botao-nf' },
      { tag: 'I2', label: 'Térmico desarmado', kind: 'chave-nf' },
    ],
    outputs: [
      { tag: 'Q0', label: 'Motor', icon: 'motor' },
      { tag: 'Q1', label: 'Aviso', icon: 'falha' },
    ],
  },
  alarme: {
    id: 'alarme',
    inputs: [
      { tag: 'I0', label: 'Porta aberta', kind: 'chave' },
      { tag: 'I1', label: 'S2 rearme', kind: 'botao-na' },
    ],
    outputs: [{ tag: 'Q0', label: 'Sirene', icon: 'sirene' }],
  },
  esteira: {
    id: 'esteira',
    inputs: [
      { tag: 'I0', label: 'B1 liga', kind: 'botao-na' },
      { tag: 'I1', label: 'B0 desliga', kind: 'botao-nf' },
      { tag: 'I3', label: 'S3 sensor de caixa', kind: 'sensor' },
    ],
    outputs: [
      { tag: 'Q0', label: 'Motor da esteira', icon: 'motor' },
      { tag: 'Q1', label: 'Lote pronto', icon: 'lampada' },
    ],
  },
};

export const initialMachine = (): MachineState => ({ travel: 0, delivered: 0, angle: 0 });

/** Whether a box is in front of the sensor. */
export function boxAtSensor(travel: number): boolean {
  const phase = travel % BOX_PITCH_MM;
  return phase >= 180 && phase < 240;
}

export function stepMachine(state: MachineState, q: Bits, dtMs: number): MachineState {
  if (!q.Q0) return state;
  const travel = state.travel + (BELT_MM_PER_S * dtMs) / 1000;
  return {
    travel,
    delivered: Math.floor((travel + BOX_PITCH_MM - 240) / BOX_PITCH_MM),
    angle: (state.angle + 0.36 * dtMs) % 360,
  };
}

/**
 * The bits the PLC reads. `active` holds the tags of the buttons pressed and of
 * the switches turned on.
 */
export function readInputs(
  machine: MachineDef,
  active: ReadonlySet<string>,
  state: MachineState,
): Bits {
  const bits: Bits = {};
  for (const input of machine.inputs) {
    const on = active.has(input.tag);
    if (input.kind === 'sensor') bits[input.tag] = boxAtSensor(state.travel);
    else if (input.kind === 'botao-nf' || input.kind === 'chave-nf') bits[input.tag] = !on;
    else bits[input.tag] = on;
  }
  return bits;
}

/** The machine of a challenge as the scan loop sees it. */
export function machineWorld(machine: MachineDef) {
  return {
    initial: initialMachine,
    read: (active: ReadonlySet<string>, state: MachineState) => readInputs(machine, active, state),
    step: stepMachine,
  };
}
