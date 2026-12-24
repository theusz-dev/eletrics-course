/**
 * The 555 of lesson 11.5 on a half breadboard, wired pin by pin in the two
 * modes: astable (R1, R2 and C) and monostable (R, C and a trigger button
 * with its pull-up). The LED shows the output; the timing comes from the
 * lesson.
 */
import { formatNumber } from '../core/format';
import type { PartMeta, PartProps } from '../types';
import {
  BOARD_TOP,
  BoardResistor,
  PoweredBoard,
  RailJumper,
  RowJumper,
  hole,
  railHole,
} from './_board-kit';
import CeramicCapacitor from './ceramic-capacitor';
import ElectrolyticCapacitor, { electrolyticSize } from './electrolytic-capacitor';
import IcDip from './ic-dip';
import { RigidJumperRun } from './jumper-wire';
import Led from './led';
import TactileButton from './tactile-button';

export interface TimerBreadboardProps {
  mode?: 'astavel' | 'monoestavel';
  r1?: number;
  r2?: number;
  farads?: number;
  /** Output level: 0 = low, 1 = high (in between: blinking too fast to see). */
  output?: number;
  pressed?: boolean;
}

/** Column of pins 1 and 8; the chip covers four columns. */
const IC = 14;
/** Strip of pin 6 (and of pin 2 in astable mode), where the capacitor is. */
const NODE = IC + 5;
const CAP_VOLTS = 16;
const CERAMIC_PITCH = 5.08;

const read = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    astable: p.mode !== 'monoestavel',
    r1: Number(p.r1) || 10e3,
    r2: Number(p.r2) || 68e3,
    farads: Number(p.farads) || 10e-6,
    output: Math.max(0, Math.min(1, Number(p.output) || 0)),
    pressed: !!p.pressed,
  };
};

const ohms = (r: number) =>
  r >= 1e6
    ? `${formatNumber(r / 1e6)} MΩ`
    : r >= 1e3
      ? `${formatNumber(r / 1e3)} kΩ`
      : `${formatNumber(r)} Ω`;
const farad = (c: number) =>
  c >= 1e-6 ? `${formatNumber(c * 1e6)} µF` : `${formatNumber(c * 1e9)} nF`;

export const meta: PartMeta = {
  id: 'timer-breadboard',
  label: '555 na protoboard',
  category: 'semicondutores',
  summary:
    'Circuito integrado 555 montado na protoboard como pisca-pisca (astável) ou temporizador (monoestável), com os resistores, o capacitor e um LED na saída.',
  defaults: {
    mode: 'astavel',
    r1: 10e3,
    r2: 68e3,
    farads: 10e-6,
    output: 1,
    pressed: false,
  },
  controls: {
    mode: {
      kind: 'select',
      label: 'Modo',
      options: [
        { value: 'astavel', label: 'Astável' },
        { value: 'monoestavel', label: 'Monoestável' },
      ],
    },
    r1: { kind: 'number', label: 'R1', min: 1e3, max: 1e6, log: true, unit: 'Ω' },
    r2: { kind: 'number', label: 'R2', min: 1e3, max: 1e6, log: true, unit: 'Ω' },
    farads: { kind: 'number', label: 'C', min: 1e-8, max: 4.7e-4, log: true, unit: 'F' },
    output: { kind: 'number', label: 'Saída (pino 3)', min: 0, max: 1, step: 1 },
    pressed: { kind: 'toggle', label: 'Botão apertado' },
  },
  annotations: (props) => {
    const p = read(props);
    const on = (row: string, col: number, y: number): [number, number, number] => {
      const h = hole(row, col);
      return [h[0], BOARD_TOP + y, h[2]];
    };
    const list = [
      { at: on('e', IC + 1.5, 5), text: '555: o pino 1 fica embaixo do chanfro, à esquerda' },
      { at: on('h', IC - 1, 4), text: p.astable ? 'R1' : 'R' },
      {
        at: on('c', NODE + 1, 10),
        text: p.astable ? 'C: entre os pinos 2 e 6 e o GND' : 'C: entre os pinos 6 e 7 e o GND',
      },
      { at: on('b', IC - 8, 10), text: 'LED na saída (pino 3)' },
    ];
    if (p.astable) list.push({ at: on('i', IC + 3, 4), text: 'R2' });
    else list.push({ at: on('e', IC + 11, 5), text: 'Botão: leva o pino 2 ao GND' });
    return list;
  },
  describe: (props) => {
    const p = read(props);
    const parts = p.astable
      ? `em modo astável, com R1 de ${ohms(p.r1)}, R2 de ${ohms(p.r2)}`
      : `em modo monoestável, com R de ${ohms(p.r1)}, um botão de disparo`;
    return `555 na protoboard ${parts} e C de ${farad(p.farads)}. O LED da saída está ${p.output > 0 ? 'aceso' : 'apagado'}.`;
  },
  view: [0.26, 0.95, 1],
  stage: { margin: 1.08 },
};

export default function TimerBreadboard(props: TimerBreadboardProps) {
  const p = read(props as PartProps);
  const ic = hole('e', IC + 1.5);
  const chipX = (hole('e', IC)[0] + hole('e', IC + 3)[0]) / 2;
  const right = hole('j', 30)[0];

  // The capacitor bridges the node and the next strips, as far as its leads need.
  const ceramic = p.farads < 1e-6;
  const pitch = ceramic ? CERAMIC_PITCH : electrolyticSize(p.farads, CAP_VOLTS).pitch;
  const span = Math.max(1, Math.round(pitch / 2.54));
  const capX = (hole('c', NODE)[0] + hole('c', NODE + span)[0]) / 2;
  const capZ = hole('c', NODE)[2];
  const led = hole('b', IC - 8);

  return (
    <PoweredBoard volts="9 V">
      {/* Both pairs of rails are powered. */}
      <RigidJumperRun
        from={railHole('top+', right)}
        to={railHole('bottom+', right)}
        color="vermelho"
      />
      <RigidJumperRun
        from={railHole('top-', right - 2.6)}
        to={railHole('bottom-', right - 2.6)}
        color="preto"
      />

      <group position={[chipX, BOARD_TOP - 3.3, ic[2] - 3.81]}>
        <IcDip pins={8} code="555" />
      </group>
      {/* Pins 8 and 4 to +, pin 1 to −. */}
      <RailJumper row="j" column={IC} rail="top+" />
      <RailJumper row="a" column={IC + 3} rail="bottom+" />
      <RailJumper row="a" column={IC} rail="bottom-" />

      {/* R1 from + to pin 7. */}
      <RailJumper row="j" column={IC - 3} rail="top+" />
      <BoardResistor ohms={p.r1} row="h" end={IC + 1} />
      {p.astable ? (
        <>
          {/* R2 from pin 7 to the node of pin 6. */}
          <BoardResistor ohms={p.r2} row="i" end={NODE} />
          {/* Pin 2 to the same node. */}
          <RowJumper row="b" from={IC + 1} to={NODE} color="amarelo" />
        </>
      ) : (
        <>
          <RowJumper row="i" from={IC + 1} to={IC + 2} color="amarelo" />
          {/* Pull-up of pin 2 and the trigger button. */}
          <BoardResistor ohms={10e3} row="c" end={IC + 1} />
          <RailJumper row="a" column={IC - 3} rail="bottom+" />
          <RowJumper row="b" from={IC + 1} to={IC + 10} color="verde" />
          <group
            position={[hole('e', IC + 11)[0], BOARD_TOP - 3.5, 0]}
            rotation={[0, Math.PI / 2, 0]}
          >
            <TactileButton size={6} pressed={p.pressed} />
          </group>
          <RailJumper row="a" column={IC + 12} rail="bottom-" />
        </>
      )}
      <RowJumper row="g" from={IC + 2} to={NODE} color="amarelo" />
      <RigidJumperRun from={hole('f', NODE)} to={hole('e', NODE)} color="amarelo" />

      {/* Capacitor from the node to −. */}
      {ceramic ? (
        <group position={[capX, BOARD_TOP - 5, capZ]}>
          <CeramicCapacitor farads={p.farads} leadLength={7} />
        </group>
      ) : (
        <group position={[capX, BOARD_TOP - 9, capZ]} rotation={[0, Math.PI, 0]}>
          <ElectrolyticCapacitor farads={p.farads} voltage={CAP_VOLTS} leadLength={6.5} />
        </group>
      )}
      <RailJumper row="a" column={NODE + span} rail="bottom-" />

      {/* Output: pin 3, 470 Ω and the LED. */}
      <RowJumper row="d" from={IC + 2} to={IC - 4} color="azul" />
      <BoardResistor ohms={470} row="b" end={IC - 4} />
      <group position={[led[0] - 1.27, BOARD_TOP - 6, hole('d', 1)[2]]}>
        <Led color="vermelho" brightness={p.output} leadLength={7} />
      </group>
      <RailJumper row="a" column={IC - 9} rail="bottom-" />
    </PoweredBoard>
  );
}
