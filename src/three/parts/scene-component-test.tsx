/**
 * Lessons 15.2 and 16.2: one loose part on the test board, wired to labelled
 * brass posts, and the multimeter with a probe on two of them. The parts are
 * drawn larger than life next to the meter so the student can see them.
 */
import { formatNumber } from '../core/format';
import { FONT_SANS, fitText, useCanvasTexture } from '../materials/textures';
import { Material } from '../materials/Material';
import { MULTIMETER_MODES } from '../instruments/multimeter';
import { Wire } from '../shapes/Wire';
import type { PartMeta, PartProps, Vec3 } from '../types';
import { MeterInUse } from './_probe-kit';
import { Shadowed, Slab, Sun } from './_scene-kit';
import DcMotor from './dc-motor';
import Diode from './diode';
import ElectrolyticCapacitor from './electrolytic-capacitor';
import FuseGlass from './fuse-glass';
import InductionMotor from './induction-motor';
import Relay from './relay';
import Resistor from './resistor';
import TransistorTo92 from './transistor-to92';

export type TestedPart =
  'fusivel' | 'resistor' | 'capacitor' | 'diodo' | 'transistor' | 'rele' | 'motor' | 'motor-ca';

export interface ComponentTestProps {
  component?: TestedPart;
  /** Post under each probe (index, left to right); −1 = probe on the bench. */
  red?: number;
  black?: number;
  /** Selector position of the meter. */
  mode?: string;
  /** Text on the meter. */
  reading?: string;
  unit?: string;
  /** What can be seen on the part: a charred body, a domed top. */
  damaged?: boolean;
  /** Relay coil fed by the bench supply. */
  energized?: boolean;
  /** Motor shaft turned by hand. */
  turning?: boolean;
  /** Colours of the three wires of the gate motor, `#rrggbb` joined by `,`. */
  wires?: string;
}

const POSTS: Record<TestedPart, string[]> = {
  fusivel: ['TAMPA 1', 'TAMPA 2'],
  resistor: ['1', '2'],
  capacitor: ['+', '−'],
  diodo: ['ÂNODO', 'FAIXA'],
  transistor: ['E', 'B', 'C'],
  rele: ['A1', 'A2', 'COM', 'NF', 'NA'],
  motor: ['1', '2'],
  'motor-ca': ['FIO 1', 'FIO 2', 'FIO 3'],
};
const NAMES: Record<TestedPart, string> = {
  fusivel: 'Fusível de vidro',
  resistor: 'Resistor',
  capacitor: 'Capacitor eletrolítico',
  diodo: 'Diodo',
  transistor: 'Transistor',
  rele: 'Relé',
  motor: 'Motor CC',
  'motor-ca': 'Motor do portão',
};
const KINDS = Object.keys(POSTS) as TestedPart[];
const TOP = 14;
const POST_Z = 58;
const POST_H = 15;
const BOARD = { w: 250, d: 170 };
/** Where the wires meet each part: half span (mm) and depth on the board. */
const ENDS: Record<TestedPart, { x: number; z: number; y: number }> = {
  fusivel: { x: 27, z: -30, y: 8 },
  resistor: { x: 46, z: -30, y: 4 },
  diodo: { x: 46, z: -30, y: 4 },
  capacitor: { x: 6, z: -30, y: 3 },
  transistor: { x: 13, z: -29, y: 4 },
  rele: { x: 21, z: -28, y: 3 },
  motor: { x: 9, z: -30, y: 5 },
  'motor-ca': { x: 14, z: -26, y: 5 },
};

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  const component = KINDS.includes(p.component as TestedPart)
    ? (p.component as TestedPart)
    : 'resistor';
  const count = POSTS[component].length;
  const post = (v: unknown) => {
    const n = Math.round(Number(v));
    return n >= 0 && n < count ? n : -1;
  };
  const colors = String(p.wires).split(',');
  return {
    component,
    red: post(p.red),
    black: post(p.black),
    mode: String(p.mode),
    reading: String(p.reading ?? ''),
    unit: String(p.unit ?? ''),
    damaged: p.damaged === true,
    energized: p.energized === true,
    turning: p.turning === true,
    colors: [0, 1, 2].map((i) => colors[i] ?? '#1f2328'),
  };
};

const postX = (i: number, n: number) => (i - (n - 1) / 2) * (n > 3 ? 46 : n === 3 ? 64 : 110);

export const meta: PartMeta = {
  id: 'scene-component-test',
  label: 'Teste de componente na bancada',
  category: 'cenas',
  summary:
    'Uma peça fora do circuito, ligada a bornes identificados, com o multímetro medindo entre dois deles.',
  defaults: {
    component: 'resistor',
    red: 0,
    black: 1,
    mode: 'ohm2k',
    reading: '0.987',
    unit: '',
    damaged: false,
    energized: false,
    turning: false,
    wires: '#1f2328,#c62828,#f4f4f2',
  },
  controls: {
    component: {
      kind: 'select',
      label: 'Peça',
      options: KINDS.map((k) => ({ value: k, label: NAMES[k] })),
    },
    red: { kind: 'number', label: 'Borne da ponta vermelha', min: -1, max: 4, step: 1 },
    black: { kind: 'number', label: 'Borne da ponta preta', min: -1, max: 4, step: 1 },
    mode: {
      kind: 'select',
      label: 'Escala',
      options: MULTIMETER_MODES.map((m) => ({
        value: m.id,
        label: m.words ? `${m.id} (${m.words})` : m.id,
      })),
    },
    damaged: { kind: 'toggle', label: 'Defeito visível' },
    energized: { kind: 'toggle', label: 'Bobina do relé alimentada' },
    turning: { kind: 'toggle', label: 'Eixo girado com a mão' },
  },
  annotations: (props) => {
    const p = resolve(props);
    const names = POSTS[p.component];
    return [
      { at: [0, TOP + 34, -36] as Vec3, text: `${NAMES[p.component]} (ampliado)` },
      ...names.map((name, i) => ({
        at: [postX(i, names.length), TOP + POST_H, POST_Z] as Vec3,
        text: `Borne ${name}`,
      })),
    ];
  },
  describe: (props) => {
    const p = resolve(props);
    const names = POSTS[p.component];
    const at = (i: number) => (i < 0 ? 'solta na bancada' : `no borne ${names[i]}`);
    const text = p.reading
      ? ` O visor mostra ${/^-?[\d.]+$/.test(p.reading) ? formatNumber(Number(p.reading), 3) : p.reading} ${p.unit}`.trimEnd() +
        '.'
      : '';
    return `${NAMES[p.component]} na bancada de teste, fora do circuito. Ponta vermelha ${at(p.red)}, ponta preta ${at(p.black)}.${text}`;
  },
  view: [0.1, 0.95, 1],
  stage: { environment: 'estudio', surface: false, margin: 0.92 },
};

function drawLabels(names: string[]) {
  return (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = '#1f2b33';
    names.forEach((name, i) => {
      const x = (postX(i, names.length) / BOARD.w + 0.5) * w;
      fitText(c, name, x, h * 0.93, w * (names.length > 3 ? 0.16 : 0.26), h * 0.085, {
        weight: 800,
        family: FONT_SANS,
      });
    });
  };
}

/** The part itself, standing on the board, and where its terminals end. */
function Subject({ p }: { p: ReturnType<typeof resolve> }) {
  switch (p.component) {
    case 'fusivel':
      return (
        <group scale={3} position={[0, TOP, -30]}>
          <FuseGlass amps={2} blown={p.damaged} />
        </group>
      );
    case 'resistor':
      return (
        <group scale={3.4} position={[0, TOP + 2, -30]}>
          <Resistor ohms={1000} tolerance={5} watts={0.5} burned={p.damaged} />
        </group>
      );
    case 'diodo':
      return (
        <group scale={3.4} position={[0, TOP + 2, -30]}>
          <Diode code="1N4007" />
        </group>
      );
    case 'capacitor':
      return (
        <group scale={2.6} position={[0, TOP, -34]}>
          <ElectrolyticCapacitor farads={470e-6} voltage={25} bulged={p.damaged} leadLength={4} />
        </group>
      );
    case 'transistor':
      return (
        <group scale={5} position={[0, TOP, -30]}>
          <TransistorTo92 code="BC548" leadLength={5} pitch={2.54} />
        </group>
      );
    case 'rele':
      return (
        <group scale={2.6} position={[0, TOP, -40]}>
          <Relay coilVoltage={12} energized={p.energized} transparentCover />
        </group>
      );
    case 'motor':
      return (
        <group scale={1.7} position={[0, TOP, -36]}>
          <DcMotor rpm={p.turning ? 20 : 0} />
        </group>
      );
    case 'motor-ca':
      return (
        <group scale={0.42} position={[0, TOP, -44]} rotation={[0, 0.5, 0]}>
          <InductionMotor phases="monofasico" />
        </group>
      );
  }
}

export default function ComponentTest(props: ComponentTestProps) {
  const p = resolve(props as PartProps);
  const names = POSTS[p.component];
  const labels = useCanvasTexture(drawLabels(names), `teste-${p.component}`, {
    width: 1250,
    height: 850,
    fonts: [`800 40px ${FONT_SANS}`],
  });
  const tip = (i: number): Vec3 | null =>
    i < 0 ? null : [postX(i, names.length), TOP + POST_H - 1, POST_Z];
  const wire = (i: number) =>
    p.component === 'motor-ca'
      ? p.colors[i]!
      : i === 0
        ? '#c4231c'
        : i === 1
          ? '#1f2023'
          : '#2f62b5';
  return (
    <Shadowed>
      <Slab
        size={[560, 24, 400]}
        position={[86, -12, 60]}
        color="#33505c"
        roughness={0.88}
        radius={6}
      />
      <Slab
        size={[BOARD.w, 12, BOARD.d]}
        position={[0, TOP - 6, 0]}
        radius={2.5}
        finish="madeira"
        color="#fff2dc"
      />
      <mesh position={[0, TOP + 0.15, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[BOARD.w, BOARD.d]} />
        <meshStandardMaterial map={labels} transparent roughness={0.8} />
      </mesh>
      <Subject p={p} />
      {names.map((name, i) => {
        const x = postX(i, names.length);
        const end = ENDS[p.component];
        const inner = (x / postX(names.length - 1, names.length)) * end.x;
        return (
          <group key={name}>
            <mesh position={[x, TOP + POST_H / 2, POST_Z]}>
              <cylinderGeometry args={[3, 3, POST_H, 24]} />
              <Material preset="brass" roughness={0.28} />
            </mesh>
            <mesh position={[x, TOP + 3, POST_Z]}>
              <cylinderGeometry args={[7, 7, 6, 6]} />
              <Material preset="brass" roughness={0.32} />
            </mesh>
            <Wire
              points={[
                [x, TOP + 6, POST_Z - 5],
                [x * 0.95, TOP + 3, POST_Z - 24],
                [inner, TOP + 3, end.z + 24],
                [inner, TOP + end.y, end.z],
              ]}
              radius={1.7}
              smooth
              material={{ preset: 'pvc', color: wire(i) }}
            />
          </group>
        );
      })}
      <MeterInUse
        position={[230, 22, 20]}
        rotation={[-0.95, -0.12, 0]}
        mode={p.mode}
        reading={p.reading}
        unit={p.unit}
        red={tip(p.red)}
        black={tip(p.black)}
        redAim={[-0.3, -1, -0.5]}
        blackAim={[-0.12, -1, -0.62]}
      />
      <Sun from={[-420, 760, 420]} radius={360} intensity={2} />
    </Shadowed>
  );
}
