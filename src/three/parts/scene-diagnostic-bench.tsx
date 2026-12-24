/**
 * Lesson 15.1: the 12 V lamp circuit mounted on a training board, with the
 * multimeter in use. Battery + → F1 (closed holder) → S1 → X1 (terminal
 * block) → L1 (21 W bulb) → return wire → battery −, and a brass post at each
 * of the six test points. The probes go to the posts given by `red` and
 * `black`; clicking a post tells the page (`kit3d:toque`, `TP0`…`TP5`).
 *
 * The fault stays hidden: only what a person would see shows (a dim lamp).
 * `reveal` opens the holder or marks the bad part once the student answered.
 */
import { DoubleSide } from 'three';
import { FONT_SANS, fitText, useCanvasTexture } from '../materials/textures';
import { Material } from '../materials/Material';
import { useDisposable, Wire } from '../shapes/Wire';
import type { PartAnnotation, PartMeta, PartProps, Vec3 } from '../types';
import { lathe } from './_power-shared';
import { MeterInUse } from './_probe-kit';
import { LampLight, Pickable, Shadowed, Slab, Sun } from './_scene-kit';
import FuseGlass from './fuse-glass';
import LampIncandescent from './lamp-incandescent';
import ScrewTerminal from './screw-terminal';
import SlaBattery from './sla-battery';
import ToggleSwitch from './toggle-switch';

export type BenchPoint = 'TP0' | 'TP1' | 'TP2' | 'TP3' | 'TP4' | 'TP5';
export type BenchFault = 'nenhum' | 'F1' | 'S1' | 'X1' | 'L1' | 'W2';

export interface DiagnosticBenchProps {
  red?: BenchPoint;
  black?: BenchPoint;
  /** Text on the meter, as the meter shows it: `12.03`. */
  reading?: string;
  switchOn?: boolean;
  /** Lamp power over its rating, 0 to 1. */
  brightness?: number;
  /** Shows this part as the faulty one. */
  reveal?: BenchFault;
}

/** Board top (mm) and the posts. */
const TOP = 16;
const ROW = 22;
const FRONT = 86;
const POST_H = 15;
const POSTS: Record<BenchPoint, [number, number]> = {
  TP0: [-172, ROW],
  TP1: [-92, ROW],
  TP2: [-14, ROW],
  TP3: [58, ROW],
  TP4: [150, ROW],
  TP5: [-172, FRONT],
};
const POINT_IDS = Object.keys(POSTS) as BenchPoint[];
const PLACES: Record<Exclude<BenchFault, 'nenhum'>, [number, number]> = {
  F1: [-132, ROW],
  S1: [-53, ROW],
  X1: [22, ROW],
  L1: [104, ROW],
  W2: [0, FRONT],
};
const FAULTS: BenchFault[] = ['nenhum', 'F1', 'S1', 'X1', 'L1', 'W2'];
const NAMES: Record<Exclude<BenchFault, 'nenhum'>, string> = {
  F1: 'fusível F1',
  S1: 'interruptor S1',
  X1: 'borne X1',
  L1: 'lâmpada L1',
  W2: 'fio de retorno',
};

const pointOf = (v: unknown, fallback: BenchPoint): BenchPoint =>
  POINT_IDS.includes(v as BenchPoint) ? (v as BenchPoint) : fallback;

function resolve(props: PartProps) {
  const p = { ...meta.defaults, ...props };
  return {
    red: pointOf(p.red, 'TP1'),
    black: pointOf(p.black, 'TP5'),
    reading: String(p.reading ?? ''),
    switchOn: p.switchOn !== false,
    brightness: Math.min(1, Math.max(0, Number(p.brightness) || 0)),
    reveal: FAULTS.includes(p.reveal as BenchFault) ? (p.reveal as BenchFault) : 'nenhum',
  };
}

const points = POINT_IDS.map((id) => ({ value: id, label: id }));

export const meta: PartMeta = {
  id: 'scene-diagnostic-bench',
  label: 'Bancada: circuito de 12 V com multímetro',
  category: 'cenas',
  summary:
    'Circuito de lâmpada de 12 V montado numa prancha, com bateria, fusível, interruptor, borne e lâmpada, seis pontos de teste e o multímetro com as pontas encostadas.',
  defaults: {
    red: 'TP1',
    black: 'TP5',
    reading: '12.00',
    switchOn: true,
    brightness: 0,
    reveal: 'nenhum',
  },
  controls: {
    red: { kind: 'select', label: 'Ponta vermelha', options: points },
    black: { kind: 'select', label: 'Ponta preta', options: points },
    reading: { kind: 'text', label: 'Leitura', maxLength: 6 },
    switchOn: { kind: 'toggle', label: 'Interruptor ligado' },
    brightness: { kind: 'number', label: 'Brilho da lâmpada', min: 0, max: 1, step: 0.05 },
    reveal: {
      kind: 'select',
      label: 'Mostrar o defeito',
      options: FAULTS.map((f) => ({ value: f, label: f === 'nenhum' ? 'Nenhum' : NAMES[f] })),
    },
  },
  annotations: () => {
    const at = (id: Exclude<BenchFault, 'nenhum'>, y: number, text: string): PartAnnotation => ({
      at: [PLACES[id][0], TOP + y, PLACES[id][1]],
      text,
    });
    return [
      { at: [-60, TOP + 102, -75], text: 'Bateria de 12 V' },
      at('F1', 20, 'F1: porta-fusível fechado'),
      at('S1', 32, 'S1: interruptor'),
      at('X1', 16, 'X1: borne de parafuso'),
      at('L1', 62, 'L1: lâmpada de 12 V, 21 W'),
      at('W2', 6, 'Fio de retorno ao negativo'),
    ];
  },
  describe: (props) => {
    const p = resolve(props);
    const lamp = p.brightness > 0.6 ? 'acesa' : p.brightness > 0.02 ? 'fraca' : 'apagada';
    return `Prancha com o circuito de 12 V: bateria, fusível, interruptor ${p.switchOn ? 'ligado' : 'desligado'}, borne e lâmpada ${lamp}. Ponta vermelha em ${p.red}, preta em ${p.black}; o multímetro mostra ${p.reading.replace('.', ',')} V.${p.reveal === 'nenhum' ? '' : ` O defeito está no ${NAMES[p.reveal]}.`}`;
  },
  view: [0.12, 0.95, 1],
  stage: { environmentIntensity: 0.55, surface: false, margin: 0.8 },
};

function drawBoard(ctx: CanvasRenderingContext2D, w: number) {
  const s = w / BOARD.w;
  const px = (x: number) => (x + BOARD.w / 2) * s;
  const pz = (z: number) => (z - BOARD.z + BOARD.d / 2) * s;
  ctx.fillStyle = '#1f2b33';
  const say = (text: string, x: number, z: number, size: number, weight = 700) =>
    fitText(ctx, text, px(x), pz(z), 90 * s, size * s, { weight, family: FONT_SANS });
  for (const id of POINT_IDS) {
    const [x, z] = POSTS[id];
    say(id, x, z + (id === 'TP5' ? -17 : 19), 9);
  }
  for (const [id, [x, z]] of Object.entries(PLACES)) if (id !== 'W2') say(id, x, z + 27, 9.5, 800);
  say('RETORNO', 0, FRONT + 13, 7.5);
}

const BOARD = { w: 380, d: 250, z: -8 };

/** Brass binding post with a colour collar: the probe rests in its dished top. */
function Post({ at: [x, z], tone }: { at: [number, number]; tone: string }) {
  const geometry = useDisposable(
    () =>
      lathe(
        [
          [0, POST_H - 1.2],
          [1.2, POST_H - 0.9],
          [2.6, POST_H],
          [4, POST_H - 0.5],
          [4.4, POST_H - 1.6],
          [4.4, 9],
          [3, 8.2],
          [3, 5],
          [7, 4.6],
          [7.4, 4],
          [7.4, 0],
          [0, 0],
        ],
        36,
      ),
    [],
  );
  return (
    <group position={[x, TOP, z]}>
      <mesh geometry={geometry}>
        <Material preset="brass" side={DoubleSide} />
      </mesh>
      <mesh position={[0, 1, 0]}>
        <cylinderGeometry args={[9.5, 10, 2, 36]} />
        <Material preset="absBlack" color={tone} />
      </mesh>
      {/* Generous invisible target for fingers. */}
      <mesh position={[0, 10, 0]} userData={{ noShadow: true }}>
        <cylinderGeometry args={[17, 17, 24, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** In-line holder: black base and cap; the cap comes off to show the fuse. */
function FuseHolder({ open }: { open: boolean }) {
  return (
    <group position={[PLACES.F1[0], TOP, PLACES.F1[1]]}>
      <Slab
        size={[46, 5, 18]}
        position={[0, 2.5, 0]}
        radius={1.2}
        color="#1d1e20"
        roughness={0.5}
      />
      <group position={[0, 6, 0]}>
        <FuseGlass size="6x30" amps={5} blown={open} />
      </group>
      {[-1, 1].map((s) => (
        <Slab
          key={s}
          size={[5, 9, 9]}
          position={[s * 17.5, 8, 0]}
          radius={0.8}
          color="#c9c6bf"
          metalness={1}
          roughness={0.3}
        />
      ))}
      <group position={open ? [0, 0, -30] : [0, 0, 0]}>
        <Slab
          size={[44, 15, 17]}
          position={[0, open ? 7.6 : 12.6, 0]}
          radius={2.4}
          color="#26282b"
          roughness={0.42}
        />
      </group>
    </group>
  );
}

function Socket() {
  return (
    <group>
      <mesh position={[0, 8, 0]}>
        <cylinderGeometry args={[13, 15, 16, 40]} />
        <Material preset="absBlack" />
      </mesh>
      <mesh position={[0, 16.4, 0]}>
        <cylinderGeometry args={[10.2, 10.2, 1, 40]} />
        <Material preset="nickel" />
      </mesh>
    </group>
  );
}

const WIRE_Y = TOP + 6;

/** Insulated wire lying on the board from post to post, with a lazy curve. */
function Run({ points, color }: { points: Vec3[]; color: string }) {
  return <Wire points={points} radius={1.5} smooth material={{ preset: 'pvc', color }} />;
}

export default function DiagnosticBench(props: DiagnosticBenchProps) {
  const p = resolve(props as PartProps);
  const legend = useCanvasTexture(drawBoard, 'prancha-v2', {
    width: 1520,
    height: 1000,
    fonts: [`800 40px ${FONT_SANS}`, `700 40px ${FONT_SANS}`],
  });
  const tip = (id: BenchPoint): Vec3 => [POSTS[id][0], TOP + POST_H - 1, POSTS[id][1]];
  const same = p.red === p.black;
  const redTip = tip(p.red);
  const blackTip = tip(p.black);
  if (same) {
    redTip[0] += 2.2;
    blackTip[0] -= 2.2;
  }
  const bad = p.reveal === 'nenhum' ? null : PLACES[p.reveal];
  const red = '#c4231c';
  const black = '#1f2023';
  const on = (id: BenchPoint, side: -1 | 1, dz = 0): Vec3 => [
    POSTS[id][0] + side * 5,
    WIRE_Y,
    POSTS[id][1] + dz,
  ];
  const link = (from: Vec3, to: Vec3, color: string, bow = 3) => (
    <Run
      color={color}
      points={[from, [(from[0] + to[0]) / 2, TOP + 2.2, (from[2] + to[2]) / 2 + bow], to]}
    />
  );
  return (
    <Shadowed>
      <Slab
        size={[700, 24, 400]}
        position={[78, -12, 0]}
        color="#33505c"
        roughness={0.88}
        radius={6}
      />
      {/* Training board: plywood on rubber feet, legends printed. */}
      <Slab
        size={[BOARD.w, 12, BOARD.d]}
        position={[0, TOP - 6, BOARD.z]}
        radius={2.5}
        finish="madeira"
        color="#fff2dc"
      />
      <mesh position={[0, TOP + 0.15, BOARD.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[BOARD.w, BOARD.d]} />
        <meshStandardMaterial map={legend} transparent roughness={0.8} />
      </mesh>
      {[-1, 1].flatMap((x) =>
        [-1, 1].map((z) => (
          <mesh
            key={`${x}${z}`}
            position={[x * (BOARD.w / 2 - 20), 2, BOARD.z + z * (BOARD.d / 2 - 20)]}
          >
            <cylinderGeometry args={[8, 9, 4, 24]} />
            <Material preset="rubber" />
          </mesh>
        )),
      )}

      <group position={[-60, TOP, -80]}>
        <SlaBattery capacity={7} />
      </group>
      <Run
        color={red}
        points={[
          [-126, TOP + 100, -99],
          [-158, TOP + 98, -84],
          [-182, TOP + 44, -44],
          [-186, TOP + 8, -4],
          on('TP0', -1),
        ]}
      />
      <Run
        color={black}
        points={[
          [6, TOP + 100, -99],
          [34, TOP + 96, -72],
          [30, TOP + 40, -36],
          [-40, TOP + 3, -14],
          [-150, TOP + 3, -12],
          [-196, TOP + 3, 14],
          [-194, TOP + 3, 66],
          on('TP5', -1),
        ]}
      />

      {POINT_IDS.map((id) => (
        <Pickable key={id} id={id}>
          <Post at={POSTS[id]} tone={id === p.red ? red : id === p.black ? '#0b0b0c' : '#5e6a72'} />
        </Pickable>
      ))}

      {link(on('TP0', 1), [-155, TOP + 4, ROW], red)}
      {link([-109, TOP + 4, ROW], on('TP1', -1), red)}
      {link(on('TP1', 1), [-64, TOP + 4, ROW], red)}
      {link([-42, TOP + 4, ROW], on('TP2', -1), red)}
      {link(on('TP2', 1), [17, TOP + 4, ROW + 6], red, 8)}
      {link([26, TOP + 4, ROW + 6], on('TP3', -1), red, 8)}
      {link(on('TP3', 1), [90, TOP + 4, ROW], red)}
      {link([118, TOP + 4, ROW], on('TP4', -1), black)}
      <Run
        color={black}
        points={[
          on('TP4', 1),
          [164, TOP + 2, 44],
          [150, TOP + 2, 78],
          [60, TOP + 2, FRONT + 2],
          [-60, TOP + 2, FRONT - 1],
          on('TP5', 1),
        ]}
      />

      <FuseHolder open={p.reveal === 'F1'} />
      <Slab
        size={[30, 14, 24]}
        position={[PLACES.S1[0], TOP + 7, ROW]}
        radius={2}
        color="#d9dadb"
        roughness={0.4}
      />
      <group position={[PLACES.S1[0], TOP + 14 - 20.5, ROW]}>
        <ToggleSwitch on={p.switchOn} />
      </group>
      <group position={[PLACES.X1[0], TOP, ROW]}>
        <ScrewTerminal ways={2} screwTurns={p.reveal === 'X1' ? 1 : 0} />
      </group>
      <group position={[PLACES.L1[0], TOP, ROW]}>
        <Socket />
        <group position={[0, 9, 0]}>
          <LampIncandescent
            variant="automotiva"
            brightness={p.brightness}
            burned={p.reveal === 'L1'}
          />
        </group>
        {p.brightness > 0.005 && (
          <LampLight
            position={[0, 46, 0]}
            brightness={p.brightness}
            reach={130}
            level={1.6}
            halo={150}
            down={false}
          />
        )}
      </group>

      {bad && (
        <mesh position={[bad[0], TOP + 0.6, bad[1]]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[30, 33.5, 64]} />
          <meshBasicMaterial color="#ff3b22" side={DoubleSide} toneMapped={false} />
        </mesh>
      )}

      <MeterInUse
        position={[266, 22, 30]}
        rotation={[-0.95, -0.12, 0]}
        mode="Vdc20"
        reading={p.reading}
        red={redTip}
        black={blackTip}
        redAim={[-0.42, -1, -0.5]}
        blackAim={[-0.12, -1, -0.62]}
      />
      <Sun from={[-420, 760, 420]} radius={440} intensity={2} />
    </Shadowed>
  );
}
