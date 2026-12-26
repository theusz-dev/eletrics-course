/**
 * Six-axis motion sensor breakout (accelerometer and gyroscope in one MEMS
 * chip), the generic blue board of hobby projects: about 21 × 16 mm, 1,6 mm
 * thick, two Ø 3 mm holes, eight pins in a row at 2,54 mm (VCC, GND, SCL,
 * SDA, XDA, XCL, AD0, INT), a 4 × 4 × 0,9 mm QFN sensor chip, a SOT-23
 * 3,3 V regulator, I2C pull-up resistors, decoupling capacitors and a power
 * LED. The axes are printed on the board. Typical dimensions; no maker's
 * marking. Exploded view: the chip's lid lifts off and shows the silicon
 * inside, a proof mass hanging on thin springs between comb fingers: when
 * the board accelerates, the mass lags and the gaps (capacitances) change.
 */
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import { OnBoard, PrintedCircuitBoard } from '../pcb/PrintedCircuitBoard';
import type { PcbLayout, Point } from '../pcb/layout';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta, Vec3 } from '../types';
import { mergeAll } from './_em-geometry';
import { BOARD_Y, HeaderPins, PIN_PITCH, SmdParts, at, box, type Smd } from './_sensor-module-kit';

export interface ImuModuleProps {
  /** Shows the movement of the proof mass (tilts the inside view). */
  tilt?: number;
}

const BOARD = { width: 21, height: 16, thickness: 1.6 };
const LABELS = ['VCC', 'GND', 'SCL', 'SDA', 'XDA', 'XCL', 'AD0', 'INT'];
const PINS: Point[] = LABELS.map((_, i) => [1.61 + i * PIN_PITCH, 14.4]);
const CHIP: Point = [10.5, 7];
const CHIP_SIZE = 4;
const CHIP_H = 0.9;
const TOP = BOARD_Y + BOARD.thickness;

const SMD: Smd[] = [
  { at: [4.2, 4], kind: 'reg' },
  { at: [4.2, 7.4], kind: 'c' },
  { at: [7, 3.2], kind: 'c', turn: true },
  { at: [14.3, 4.6], kind: 'r', turn: true },
  { at: [16.1, 4.6], kind: 'r', turn: true },
  { at: [14.3, 9.4], kind: 'c' },
  { at: [17.6, 9.4], kind: 'r' },
  { at: [17.4, 2.6], kind: 'led' },
];

const LAYOUT: PcbLayout = {
  ...BOARD,
  corner: 0.8,
  mask: 'azul',
  pads: [
    ...PINS.map((p, i) => ({
      id: `J1.${LABELS[i]}`,
      at: p,
      drill: 1,
      size: 1.7,
      shape: i === 0 ? ('square' as const) : ('round' as const),
    })),
    ...[-1, 0, 1].flatMap((k) => [
      {
        at: [CHIP[0] - 2.2, CHIP[1] + k * 0.65] as Point,
        size: [0.6, 0.3] as Point,
        shape: 'rect' as const,
      },
      {
        at: [CHIP[0] + 2.2, CHIP[1] + k * 0.65] as Point,
        size: [0.6, 0.3] as Point,
        shape: 'rect' as const,
      },
    ]),
  ],
  holes: [
    { at: [2.2, 2.2], drill: 3 },
    { at: [18.8, 2.2], drill: 3 },
  ],
  traces: [
    {
      points: [
        [1.61, 14.4],
        [1.61, 11],
        [4.2, 9],
      ],
      width: 0.5,
    },
    {
      points: [
        [6.69, 14.4],
        [6.69, 11.5],
        [8.3, 9.5],
        [8.3, 7.65],
      ],
      width: 0.3,
    },
    {
      points: [
        [9.23, 14.4],
        [9.23, 11],
        [10.5, 9.2],
      ],
      width: 0.3,
    },
    {
      points: [
        [17.0, 14.4],
        [17.0, 12],
        [12.7, 8.3],
      ],
      width: 0.3,
    },
    {
      points: [
        [19.31, 14.4],
        [19.31, 11],
        [17.6 + 0.6, 9.4],
      ],
      width: 0.3,
    },
  ],
  pours: [
    {
      outline: [
        [0.6, 0.6],
        [20.4, 0.6],
        [20.4, 15.4],
        [0.6, 15.4],
      ],
      side: 'bottom',
      net: 'GND',
      clearance: 0.5,
    },
  ],
  silk: [
    ...LABELS.map((label, i) => ({
      kind: 'text' as const,
      at: [PINS[i]![0], 12.3] as Point,
      text: label,
      size: 0.6,
      rotation: 90,
    })),
    {
      kind: 'line',
      points: [
        [11.5, 2.2],
        [14.5, 2.2],
      ],
      width: 0.18,
    },
    {
      kind: 'line',
      points: [
        [14.0, 1.8],
        [14.5, 2.2],
        [14.0, 2.6],
      ],
      width: 0.18,
    },
    { kind: 'text', at: [15.3, 2.2], text: 'X', size: 0.9 },
    {
      kind: 'line',
      points: [
        [11.5, 2.2],
        [11.5, 0.9],
      ],
      width: 0.18,
    },
    { kind: 'text', at: [10.8, 1.1], text: 'Y', size: 0.9 },
    { kind: 'rect', at: CHIP, size: [CHIP_SIZE + 0.8, CHIP_SIZE + 0.8], width: 0.12 },
  ],
};

const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);

export const meta: PartMeta = {
  id: 'imu-module',
  label: 'Módulo acelerômetro e giroscópio',
  category: 'sensores',
  summary:
    'Placa de sensor de movimento de 6 eixos: um chip MEMS com acelerômetro e giroscópio de 3 eixos, regulador, resistores do I2C e oito pinos.',
  defaults: { tilt: 0 },
  controls: {
    tilt: {
      kind: 'number',
      label: 'Aceleração no eixo X (vista por dentro)',
      min: -2,
      max: 2,
      step: 0.1,
      unit: 'g',
    },
  },
  annotations: [
    { at: [0, 0, 0], anchor: 'imu-chip', text: 'Chip MEMS: acelerômetro e giroscópio de 3 eixos' },
    {
      at: [0, 0, 0],
      anchor: 'imu-mass',
      text: 'Massa de prova presa por molas finas',
      exploded: true,
    },
    {
      at: [0, 0, 0],
      anchor: 'imu-comb',
      text: 'Pentes: a distância entre os dedos muda a capacitância',
      exploded: true,
    },
    { at: [0, 0, 0], anchor: 'imu-axes', text: 'Setas X e Y: como o chip está montado' },
    { at: [0, 0, 0], anchor: 'imu-reg', text: 'Regulador de 3,3 V: a placa aceita 5 V no VCC' },
    {
      at: [0, 0, 0],
      anchor: 'imu-pins',
      text: 'Pinos: alimentação, I2C (SCL e SDA), endereço e interrupção',
    },
  ],
  explode: true,
  describe: () =>
    'Módulo de sensor de movimento de 21 × 16 mm, placa azul com dois furos de fixação e oito pinos em fila (VCC, GND, SCL, SDA, XDA, XCL, AD0 e INT). No meio, um chip MEMS de 4 × 4 mm com acelerômetro e giroscópio de 3 eixos; em volta, o regulador de 3,3 V, os resistores do barramento I2C, capacitores e o LED de energia. As setas X e Y impressas na placa mostram a orientação dos eixos. Na vista explodida, a tampa do chip sobe e mostra a massa de prova presa por molas, entre pentes de dedos de silício.',
  view: [0.55, 0.85, 1],
};

/** The silicon inside the chip: frame, proof mass, springs and comb fingers (die scale ×1). */
function Die({ shift }: { shift: number }) {
  const s = 2.8;
  const frame = useDisposable(
    () =>
      mergeAll([
        box(s, 0.25, 0.3, 0, 0, -s / 2 + 0.15),
        box(s, 0.25, 0.3, 0, 0, s / 2 - 0.15),
        box(0.3, 0.25, s, -s / 2 + 0.15, 0, 0),
        box(0.3, 0.25, s, s / 2 - 0.15, 0, 0),
        // Fixed fingers on both sides of the mass.
        ...[-0.75, -0.45, -0.15, 0.15, 0.45, 0.75].flatMap((z) => [
          box(0.55, 0.22, 0.08, -1.0, 0, z + 0.07),
          box(0.55, 0.22, 0.08, 1.0, 0, z + 0.07),
        ]),
      ]),
    [],
  );
  const mass = useDisposable(
    () =>
      mergeAll([
        box(1.3, 0.22, 1.7, 0, 0, 0),
        ...[-0.75, -0.45, -0.15, 0.15, 0.45, 0.75].flatMap((z) => [
          box(0.55, 0.2, 0.08, -0.85, 0, z - 0.07),
          box(0.55, 0.2, 0.08, 0.85, 0, z - 0.07),
        ]),
        // Folded springs up to the frame.
        box(0.06, 0.18, 0.5, -0.4, 0, -1.05),
        box(0.06, 0.18, 0.5, 0.4, 0, -1.05),
        box(0.06, 0.18, 0.5, -0.4, 0, 1.05),
        box(0.06, 0.18, 0.5, 0.4, 0, 1.05),
      ]),
    [],
  );
  return (
    <group>
      <mesh geometry={frame}>
        <Material color="#5d6b7a" metalness={0.6} roughness={0.35} />
      </mesh>
      <group position={[shift, 0.02, 0]}>
        <mesh geometry={mass}>
          <Material color="#9aa8b6" metalness={0.7} roughness={0.3} />
        </mesh>
        <Anchor name="imu-mass" position={[0, 0.25, 0]} />
      </group>
      <Anchor name="imu-comb" position={[1.0, 0.25, 0.6]} />
    </group>
  );
}

export default function ImuModule(props: ImuModuleProps) {
  const p = { ...meta.defaults, ...props };
  // The mass lags behind the acceleration: it moves the other way, a few µm (drawn much larger).
  const shift = -0.06 * clamp(Number(p.tilt) || 0, -2, 2);
  const leads = useDisposable(
    () =>
      mergeAll(
        [-1, 0, 1].flatMap((k) => [
          box(0.5, 0.2, 0.25, -CHIP_SIZE / 2 - 0.1, 0, k * 0.65),
          box(0.5, 0.2, 0.25, CHIP_SIZE / 2 + 0.1, 0, k * 0.65),
        ]),
      ),
    [],
  );
  const chipAt = at(BOARD, CHIP, 0);
  const pinsAt: Vec3 = [0, 1.5, PINS[0]![1] - BOARD.height / 2];
  return (
    <group>
      <group position={[0, BOARD_Y, 0]}>
        <PrintedCircuitBoard layout={LAYOUT}>
          <OnBoard layout={LAYOUT} at={[BOARD.width / 2, BOARD.height / 2]}>
            <Anchor name="imu-axes" position={at(BOARD, [12.5, 2.2], 0.1)} />
            <Anchor name="imu-reg" position={at(BOARD, SMD[0]!.at, 1.1)} />
          </OnBoard>
        </PrintedCircuitBoard>
      </group>
      <SmdParts board={BOARD} parts={SMD} y={TOP} led="#ff4636" />
      <group position={[chipAt[0], TOP, chipAt[2]]}>
        {/* Package base (the die sits on it) and the leads. */}
        <mesh geometry={leads}>
          <Material preset="tin" />
        </mesh>
        <mesh position={[0, 0.15, 0]}>
          <boxGeometry args={[CHIP_SIZE, 0.3, CHIP_SIZE]} />
          <Material preset="epoxyBlack" />
        </mesh>
        <group position={[0, 0.3, 0]}>
          <Die shift={shift} />
        </group>
        <Explode offset={[0, 6, 0]}>
          <mesh position={[0, 0.3 + (CHIP_H - 0.3) / 2, 0]}>
            <boxGeometry args={[CHIP_SIZE, CHIP_H - 0.3, CHIP_SIZE]} />
            <Material preset="epoxyBlack" />
          </mesh>
          <Anchor name="imu-chip" position={[0, CHIP_H, 0]} />
        </Explode>
      </group>
      <HeaderPins board={BOARD} pins={PINS} />
      <Anchor name="imu-pins" position={pinsAt} />
    </group>
  );
}
