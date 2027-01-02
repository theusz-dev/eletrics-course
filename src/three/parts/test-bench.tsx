/**
 * The automated test bench of module 44: a programmable supply feeds the board
 * under test, the multimeter watches its 3,3 V rail and a relay module takes
 * the place of the finger on the USER button. The two instruments are drawn at
 * 60 % of their size next to the 90 × 56 mm board, so the board stays readable.
 */
import { Anchor } from '../core/view';
import BenchPowerSupply from '../instruments/bench-power-supply';
import { BananaPlug, PLUG_LENGTH, type LeadColor } from '../instruments/_leads';
import Multimeter, { MULTIMETER_JACKS } from '../instruments/multimeter';
import { Material } from '../materials/Material';
import { Wire } from '../shapes/Wire';
import type { PartAnnotation, PartMeta, PartProps, Vec3 } from '../types';
import { Lead, Plug, PLUG_L } from './_dupont';
import { RoundedBox, Tag } from './_lesson-scene-kit';
import CortexBoard, { cortexPin } from './cortex-board';
import RelayModule from './relay-module';

export interface TestBenchProps {
  /** Supply output on. */
  on?: boolean;
  voltage?: number;
  /** Current shown on the supply, in amperes. */
  current?: number;
  /** The supply is holding the current limit. */
  limit?: boolean;
  /** Text on the multimeter; empty = meter off. */
  reading?: string;
  /** Relay closed: the button is "pressed". */
  relay?: boolean;
  /** Green LED of the board, 0 to 1. */
  led?: number;
}

/** Scale of the instruments. */
const S = 0.6;
const PSU_AT: Vec3 = [-62, 0, -86];
const DMM_AT: Vec3 = [62, 0, -24];
const BOARD_AT: Vec3 = [30, 0, 52];
const RELAY_AT: Vec3 = [-58, 0, 58];
const USB_AT: Vec3 = [-108, 0, 58];

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** A point of an instrument in the space of the bench. */
const scaled = (local: Vec3, at: Vec3): Vec3 => [
  at[0] + local[0] * S,
  at[1] + local[1] * S,
  at[2] + local[2] * S,
];
const pin = (name: string): Vec3 => add(cortexPin(name), BOARD_AT);

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    on: p.on === true,
    voltage: Number(p.voltage) || 0,
    current: Number(p.current) || 0,
    limit: p.limit === true,
    reading: String(p.reading ?? ''),
    relay: p.relay === true,
    led: Number(p.led) || 0,
  };
};
const br = (v: number, d: number) => v.toFixed(d).replace('.', ',');

export const meta: PartMeta = {
  id: 'test-bench',
  label: 'Bancada de teste automático',
  category: 'cenas',
  summary:
    'Fonte programável, multímetro e um relé no lugar do dedo, todos ligados à placa em teste e comandados por um script no computador.',
  defaults: {
    on: true,
    voltage: 5,
    current: 0.004,
    limit: false,
    reading: '3.297',
    relay: false,
    led: 1,
  },
  controls: {
    on: { kind: 'toggle', label: 'Saída da fonte ligada' },
    current: { kind: 'number', label: 'Corrente', min: 0, max: 0.1, step: 0.001, unit: 'A' },
    reading: { kind: 'text', label: 'Leitura do multímetro', maxLength: 6 },
    relay: { kind: 'toggle', label: 'Relé fechado (botão apertado)' },
  },
  annotations: () => {
    const n = (anchor: string, text: string): PartAnnotation => ({ at: [0, 0, 0], anchor, text });
    return [
      n('tb-psu', 'Fonte programável: o script liga a saída e lê a corrente'),
      n('tb-dmm', 'Multímetro: o script lê a tensão do trilho de 3,3 V'),
      n('tb-relay', 'Relé em paralelo com o botão: aperta no lugar do dedo'),
      n('tb-dut', 'Placa em teste: responde pela serial'),
    ];
  },
  describe: (props) => {
    const p = resolve(props);
    return [
      'Bancada com a fonte de alimentação ao fundo à esquerda, o multímetro à direita, o módulo relé e a placa em teste na frente.',
      p.on
        ? `A fonte mostra ${br(p.voltage, 2)} V e ${br(p.current, 3)} A${p.limit ? ', no limite de corrente' : ''}.`
        : 'A saída da fonte está desligada.',
      p.reading ? `O multímetro mostra ${p.reading.replace('.', ',')} V.` : '',
      p.relay ? 'O relé está fechado, apertando o botão da placa.' : '',
    ]
      .filter(Boolean)
      .join(' ');
  },
  view: [0.06, 0.8, 1],
  stage: { surface: 'tapete', margin: 1.06 },
};

/** Banana plug in a socket that faces +Z, and its cable to a header pin. */
function PinLead({
  from,
  to,
  color,
  sag,
}: {
  from: Vec3;
  to: Vec3;
  color: LeadColor;
  sag: number;
}) {
  const out: Vec3 = [from[0], from[1], from[2] + (PLUG_LENGTH - 1) * S];
  const end: Vec3 = [to[0], to[1] + PLUG_L, to[2]];
  return (
    <group>
      <group position={from} rotation={[Math.PI / 2, 0, 0]} scale={S}>
        <BananaPlug color={color} />
      </group>
      <Wire
        points={[
          out,
          [out[0], out[1] - 1, out[2] + 7],
          [out[0] + (end[0] - out[0]) * 0.45, Math.max(end[1] + sag, 8), out[2] + 14],
          [end[0], end[1] + 11, end[2] - 4],
          end,
        ]}
        radius={1.15}
        smooth
        material={{ preset: 'pvc', color: color === 'vermelho' ? '#c0231c' : '#202124' }}
      />
      <Plug at={to} color={color === 'vermelho' ? '#a81d18' : '#1b1b1d'} />
    </group>
  );
}

export default function TestBench(props: TestBenchProps) {
  const p = resolve(props as PartProps);
  const jack = (k: 'VΩ' | 'COM'): Vec3 => scaled(MULTIMETER_JACKS[k], DMM_AT);
  const way = (i: number): Vec3 => [RELAY_AT[0] + 25.5, 7, RELAY_AT[2] - 5.08 + i * 5.08];
  const usb = (x: number, z = 0): Vec3 => [USB_AT[0] + x, 6, USB_AT[2] + z];
  return (
    <group>
      <group position={PSU_AT} scale={S}>
        <BenchPowerSupply
          on={p.on}
          voltage={p.voltage}
          current={p.current}
          mode={p.limit ? 'CC' : 'CV'}
        />
        <Anchor name="tb-psu" position={[0, 150, 130]} />
      </group>
      <group position={DMM_AT} scale={S}>
        <Multimeter
          mode={p.reading ? 'Vdc20' : 'off'}
          reading={p.reading}
          leads="nenhuma"
          backlight={!!p.reading}
        />
        <Anchor name="tb-dmm" position={[0, 165, 14]} />
      </group>
      <group position={BOARD_AT}>
        <CortexBoard power={p.on && !p.limit} led={p.led} button={p.relay} serial={p.relay} />
        <Anchor name="tb-dut" position={[14, 7, 2]} />
      </group>
      <group position={RELAY_AT}>
        <RelayModule on={p.relay} />
        <Anchor name="tb-relay" position={[3, 20, 0]} />
      </group>

      {/* Supply to the board, and the meter on the 3,3 V rail. */}
      <PinLead from={scaled([44, 30, 148], PSU_AT)} to={pin('5V')} color="vermelho" sag={6} />
      <PinLead from={scaled([0, 30, 148], PSU_AT)} to={pin('GND')} color="preto" sag={2} />
      <PinLead from={jack('VΩ')} to={pin('3V3')} color="vermelho" sag={9} />
      <PinLead from={jack('COM')} to={add(pin('PB1'), [2.54, 0, 0])} color="preto" sag={4} />

      {/* Relay contacts in parallel with the USER button. */}
      {(
        [
          [way(0), pin('PC13'), '#e0b21c'],
          [way(1), pin('BOOT'), '#3f444b'],
        ] as const
      ).map(([a, b, color]) => (
        <group key={color}>
          <Wire
            points={[
              a,
              [a[0] + 8, a[1] + 1, a[2]],
              [(a[0] + b[0]) / 2, b[1] + PLUG_L + 8, (a[2] + b[2]) / 2],
              [b[0], b[1] + PLUG_L + 7, b[2]],
              [b[0], b[1] + PLUG_L, b[2]],
            ]}
            radius={0.85}
            smooth
            material={{ preset: 'pvc', color }}
          />
          <Plug at={b} />
        </group>
      ))}

      {/* USB adapter that drives the relay, its three wires and its cable. */}
      <group position={USB_AT} rotation={[0, 0, 0]}>
        <RoundedBox size={[34, 11, 20]} radius={2} position={[0, 5.5, 0]}>
          <Material preset="absDark" color="#23262b" />
        </RoundedBox>
        <Tag
          text="USB · RELÉ"
          width={26}
          height={6}
          position={[0, 11.05, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          color="#e8ebee"
        />
      </group>
      {['#c0231c', '#202124', '#e0b21c'].map((color, i) => (
        <Lead
          key={color}
          from={[USB_AT[0] + 13, 1, USB_AT[2] - 2.54 + i * 2.54]}
          to={[RELAY_AT[0] - 22.2, 4, RELAY_AT[2] - 2.54 + i * 2.54]}
          color={color}
          lift={4 + i}
        />
      ))}
      <Wire
        points={[
          usb(0, -9),
          usb(0, -18),
          [usb(4)[0], 2.2, 16],
          [usb(24)[0], 2.2, -14],
          [usb(28)[0], 2.2, -70],
        ]}
        radius={1.9}
        smooth
        material={{ preset: 'pvc', color: '#26282c' }}
      />
      {/* Serial cable of the board, towards the computer. */}
      <mesh position={add(BOARD_AT, [-56, 5.6, -11])}>
        <boxGeometry args={[19, 5.4, 10]} />
        <Material preset="absBlack" roughness={0.55} />
      </mesh>
      <Wire
        points={[
          add(BOARD_AT, [-65, 5.6, -11]),
          add(BOARD_AT, [-73, 5, -12]),
          add(BOARD_AT, [-77, 2.2, -28]),
          add(BOARD_AT, [-74, 2.2, -62]),
          add(BOARD_AT, [-76, 2.2, -120]),
        ]}
        radius={1.9}
        smooth
        material={{ preset: 'pvc', color: '#26282c' }}
      />
    </group>
  );
}
