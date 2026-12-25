/**
 * Single-door household refrigerator (about 240 L, 550 × 1.450 × 550 mm) with
 * the freezer compartment inside: foam-filled cabinet, roll-bond aluminium
 * evaporator that is the freezer box itself, thermostat and lamp housing, and
 * behind it the wire-on-tube condenser, the filter drier, the capillary tube
 * and the hermetic reciprocating compressor. On the compressor's hermetic
 * terminals (C on top, S and R below) sit the PTC start relay and the overload
 * protector. Sizes from typical R600a/R134a compressors (shell 176 × 140 ×
 * 165 mm) and refrigerators of this class; no brand.
 *
 * The simulation drives `running` (refrigerant and pump move), `door` (opens
 * it and lights the lamp), `protector` (bimetal disc open) and `temperature`
 * of the compressor shell, painted in false colour with `heatView`. `side`
 * turns the refrigerator to show its back.
 */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import {
  BoxGeometry,
  CylinderGeometry,
  DoubleSide,
  Path,
  Shape,
  SphereGeometry,
  TorusGeometry,
  type Group,
} from 'three';
import { formatNumber } from '../core/format';
import { useReducedMotion } from '../core/motion';
import { Anchor, Explode } from '../core/view';
import { emission, GlowSprite } from '../fx/glow';
import { Material } from '../materials/Material';
import { FONT_SANS, fitText, getNoiseTexture, useCanvasTexture } from '../materials/textures';
import { roundedPath, smoothPath, tube } from '../shapes/geometry';
import { useDisposable } from '../shapes/Wire';
import type { PartAnnotation, PartMeta, PartProps, Vec3 } from '../types';
import { boxBetween, PulseFlow, rod } from './_appliance-b';
import {
  addRoundedRect,
  extrudeAlongZ,
  extrudeUp,
  mergeAll,
  roundedBox,
  roundedRectShape,
} from './_em-geometry';
import { Decal, useSmooth } from './_em-kit';
import { heatColor } from './_heat-color';
import { arc, chamferedSquare, circle, extrudeY, polygon, type Pt } from './_motor-geometry';
import { HelixCurve, lathe, shellProfile } from './_power-shared';

export interface RefrigeratorProps {
  /** Compressor on: the refrigerant moves. */
  running?: boolean;
  /** Door open: the lamp lights. */
  door?: boolean;
  /** Overload protector open. */
  protector?: boolean;
  /** Compressor shell temperature (°C). */
  temperature?: number;
  /** False-colour heat on the compressor shell. */
  heatView?: boolean;
  /** The whole refrigerator, or only the compressor with its relay and protector. */
  show?: 'completo' | 'compressor';
  /** Which side of the refrigerator faces the camera. */
  side?: 'frente' | 'costas';
}

const TAU = Math.PI * 2;
const W = 550;
const H = 1450;
const Z_BACK = -265;
const Z_FRONT = 225;
/** Freezer box. */
const FZ = { x: 215, y0: 1215, y1: 1385, z0: -212, z1: 130 };
const GRID_Z = -297;
/** Compressor in the machine compartment; its terminals (+X) face the back. */
const COMP: Vec3 = [0, 32, -152];
/** Terminal block on the compressor shell. */
const PIN_Y = 70;
const PINS: { name: 'C' | 'S' | 'R'; y: number; z: number }[] = [
  { name: 'C', y: PIN_Y + 11, z: 0 },
  { name: 'S', y: PIN_Y - 7, z: 9.5 },
  { name: 'R', y: PIN_Y - 7, z: -9.5 },
];

const HOT = '#ff2d16';
const WARM = '#ff9a1f';
const COLD = '#1f8dff';
const ICY = '#7fd4ff';

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    running: p.running === true && p.protector !== true,
    door: p.door === true,
    protector: p.protector === true,
    temperature: Number(p.temperature) || 0,
    heatView: p.heatView === true,
    alone: p.show === 'compressor',
    back: p.side === 'costas',
  };
};

export const meta: PartMeta = {
  id: 'refrigerator',
  label: 'Geladeira',
  category: 'saidas',
  summary:
    'Geladeira de uma porta com congelador, aberta peça por peça: compressor hermético com relé PTC e protetor térmico, condensador, filtro secador, capilar, evaporador e termostato.',
  defaults: {
    running: false,
    door: false,
    protector: false,
    temperature: 45,
    heatView: false,
    show: 'completo',
    side: 'frente',
  },
  controls: {
    running: { kind: 'toggle', label: 'Compressor ligado' },
    door: { kind: 'toggle', label: 'Porta aberta' },
    protector: { kind: 'toggle', label: 'Protetor térmico aberto' },
    temperature: {
      kind: 'number',
      label: 'Temperatura do compressor',
      min: 25,
      max: 140,
      step: 5,
      unit: '°C',
    },
    heatView: { kind: 'toggle', label: 'Mostrar o calor em cores' },
    show: {
      kind: 'select',
      label: 'Mostrar',
      options: [
        { value: 'completo', label: 'Geladeira completa' },
        { value: 'compressor', label: 'Só o compressor' },
      ],
    },
    side: {
      kind: 'select',
      label: 'Lado',
      options: [
        { value: 'frente', label: 'Frente' },
        { value: 'costas', label: 'Costas' },
      ],
    },
  },
  annotations: (props) => {
    const p = resolve(props);
    const at: Vec3 = [0, 0, 0];
    const protector = p.protector
      ? 'Protetor térmico aberto: cortou o C'
      : 'Protetor térmico, em série com o C';
    if (p.alone) {
      const notes: PartAnnotation[] = [
        { at, anchor: 'rele', text: 'Relé PTC: dá a partida pelo S' },
        { at, anchor: 'protetor', text: protector },
        { at, anchor: 'pinos', text: 'Pinos C, S e R', exploded: true },
        { at, anchor: 'bobinas', text: 'Estator: marcha e partida', exploded: true },
        { at, anchor: 'pistao', text: 'Pistão: comprime o gás', exploded: true },
        { at, anchor: 'carcaca', text: 'Carcaça soldada (hermética)' },
        { at, anchor: 'descarga', text: 'Descarga: gás quente' },
        { at, anchor: 'succao', text: 'Sucção: gás frio' },
      ];
      return notes;
    }
    const notes: PartAnnotation[] = [
      { at, anchor: 'evaporador', text: 'Evaporador: tira o calor de dentro' },
      { at, anchor: 'termostato', text: 'Termostato: liga e desliga o compressor' },
      { at, anchor: 'lampada', text: p.door ? 'Lâmpada: porta aberta' : 'Lâmpada da porta' },
      { at, anchor: 'condensador', text: 'Condensador: solta o calor atrás' },
      { at, anchor: 'filtro', text: 'Filtro secador' },
      { at, anchor: 'capilar', text: 'Tubo capilar: derruba a pressão' },
      { at, anchor: 'carcaca', text: 'Compressor hermético' },
      { at, anchor: 'protetor', text: p.protector ? protector : 'Relé PTC e protetor térmico' },
    ];
    return notes;
  },
  explode: true,
  cutaway: true,
  cut: (props) =>
    resolve(props).alone
      ? { normal: [0, 0, -1], through: [0, 0, 0] }
      : { normal: [-1, 0, 0], through: [0, 0, 0] },
  describe: (props) => {
    const p = resolve(props);
    const state = p.running ? 'ligado' : 'parado';
    const guard = `protetor térmico ${p.protector ? 'aberto' : 'fechado'}`;
    const shell = `carcaça a ${formatNumber(Math.round(p.temperature))} °C`;
    if (p.alone)
      return `Compressor hermético de geladeira ${state}, ${shell}, com relé de partida PTC nos pinos S e R e ${guard} no pino C.`;
    return `Geladeira de uma porta vista ${p.back ? 'por trás' : 'de frente'}, com a porta ${p.door ? 'aberta e a lâmpada acesa' : 'fechada'}, compressor ${state}, ${shell} e ${guard}.`;
  },
  view: [1.05, 0.34, 1.15],
  stage: { margin: 1.12 },
  animated: (props) => resolve(props).running,
};

/** Outline of the cabinet seen from the front; `niche` opens the machine compartment. */
function cabinetOutline(niche: boolean): Shape {
  const s = new Shape();
  const r = 16;
  const x = W / 2;
  s.moveTo(-x, 25);
  if (niche) {
    s.lineTo(-x + 24, 25);
    s.lineTo(-x + 24, 295);
    s.lineTo(x - 24, 295);
    s.lineTo(x - 24, 25);
  }
  s.lineTo(x, 25);
  s.lineTo(x, H - r);
  s.absarc(x - r, H - r, r, 0, Math.PI / 2, false);
  s.lineTo(-x + r, H);
  s.absarc(-x + r, H - r, r, Math.PI / 2, Math.PI, false);
  s.closePath();
  return s;
}

const slab = (shape: Shape, z0: number, z1: number, bevel = 0) =>
  extrudeAlongZ(shape, z1 - z0, bevel).translate(0, 0, (z0 + z1) / 2);

function withHole(shape: Shape, w: number, y0: number, y1: number, r = 18): Shape {
  const hole = new Path();
  addRoundedRect(hole, w, y1 - y0, r, 0, (y0 + y1) / 2, true);
  shape.holes.push(hole);
  return shape;
}

/** Condenser passes, from the top (hot gas) to the bottom (liquid). */
const PASSES = 16;
const PASS_Y = (i: number) => 1335 - i * 64;
const PASS_X = 226;
const DISCHARGE: Vec3 = [-84, 92, -176];
const SUCTION: Vec3 = [-86, 142, -124];
const CONDENSER: Vec3[] = [
  DISCHARGE,
  [-120, 92, -210],
  [-120, 60, -285],
  [-248, 60, GRID_Z],
  [-248, PASS_Y(0), GRID_Z],
  ...Array.from({ length: PASSES }, (_, i): Vec3[] => {
    const y = PASS_Y(i);
    const s = i % 2 === 0 ? 1 : -1;
    const start: Vec3[] = i === 0 ? [] : [[-s * PASS_X, y, GRID_Z]];
    return [...start, [i === PASSES - 1 ? -200 : s * PASS_X, y, GRID_Z]];
  }).flat(),
  [-205, 335, GRID_Z],
  [-205, 180, GRID_Z],
];
const FILTER_Y: [number, number] = [205, 300];
const CAP_COIL: Vec3 = [-172, 150, GRID_Z + 6];
/** Capillary after its coil: up the back and into the freezer box. */
const CAPILLARY: Vec3[] = [
  [-205, 180, GRID_Z],
  [-205, 130, GRID_Z],
  [-172, 116, GRID_Z + 6],
  [-60, 130, GRID_Z + 12],
  [-60, 1300, -280],
  [-60, 1300, -214],
];
const EVAPORATOR: Vec3[] = [
  [-60, 1300, FZ.z0],
  [-FZ.x, 1364, FZ.z0],
  ...[1364, 1322, 1280, 1240].flatMap((y, i): Vec3[] =>
    i % 2 === 0
      ? [
          [-FZ.x, y, -185],
          [-FZ.x, y, 100],
        ]
      : [
          [-FZ.x, y, 100],
          [-FZ.x, y, -185],
        ],
  ),
  ...[-185, -132, -79, -26, 27, 80, 133, 186].flatMap((x, i): Vec3[] =>
    i % 2 === 0
      ? [
          [x, FZ.y0, -185],
          [x, FZ.y0, 100],
        ]
      : [
          [x, FZ.y0, 100],
          [x, FZ.y0, -185],
        ],
  ),
  [186, FZ.y0, FZ.z0 + 4],
  [-95, FZ.y0, FZ.z0 + 4],
];
const RETURN: Vec3[] = [
  [-95, FZ.y0, -214],
  [-95, FZ.y0, -280],
  [-95, 235, -282],
  [-95, 142, -240],
  SUCTION,
];

export default function Refrigerator(props: RefrigeratorProps) {
  const p = resolve(props as PartProps);
  const noise = getNoiseTexture();
  const door = useRef<Group>(null);
  const button = useRef<Group>(null);

  useSmooth(
    [p.door ? 1 : 0],
    ([open = 0]) => {
      if (door.current) door.current.rotation.y = -open * 1.95;
      if (button.current) button.current.position.z = 4 * Math.min(open * 8, 1);
    },
    6,
  );

  if (p.alone)
    return (
      <group>
        <Compressor {...p} alone />
      </group>
    );

  return (
    <group rotation={[0, p.back ? Math.PI : 0, 0]}>
      <Cabinet />

      {/* Door: hinged on the left. */}
      <Explode offset={[-330, 0, 330]}>
        <group ref={door} position={[-W / 2 + 6, 0, Z_FRONT + 7]}>
          <Door />
        </group>
      </Explode>
      <group ref={button}>
        <mesh position={[-W / 2 + 18, 1130, Z_FRONT]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[5, 5, 12, 20]} />
          <Material preset="absWhite" />
        </mesh>
      </group>

      {/* Freezer box (evaporator), thermostat with the lamp, shelves. */}
      <Explode offset={[0, 0, 420]}>
        <Evaporator running={p.running} />
        <ThermostatHousing lit={p.door} noise={noise} />
      </Explode>
      <Explode offset={[0, 0, 420]} delay={0.15}>
        <Shelves />
      </Explode>

      {/* Machine side, at the back. */}
      <Explode offset={[0, 0, -680]}>
        <Condenser running={p.running} />
        <group position={COMP} rotation={[0, Math.PI / 2, 0]}>
          <Compressor {...p} />
        </group>
      </Explode>
    </group>
  );
}

function Cabinet() {
  const shell = useDisposable(
    () =>
      mergeAll([
        slab(withHole(cabinetOutline(false), 480, 80, 1405), -15, Z_FRONT),
        slab(withHole(cabinetOutline(false), 480, 330, 1405), -50, -15),
        slab(withHole(cabinetOutline(true), 480, 330, 1405), -230, -50),
        slab(cabinetOutline(true), Z_BACK, -230),
      ]),
    [],
  );
  const gasket = useDisposable(
    () => slab(withHole(roundedAt(W - 14, 90, H - 10, 14), 486, 100, 1400), Z_FRONT, 232, 2),
    [],
  );
  const metal = useDisposable(
    () =>
      mergeAll([
        // Compressor rail, front plinth and the levelling feet.
        boxBetween([-250, 26, -256], [250, 32, -52]),
        ...[-1, 1].flatMap((s) => [
          new CylinderGeometry(15, 17, 22, 28).translate(s * 235, 11, 190),
          new CylinderGeometry(6, 6, 10, 16).translate(s * 235, 24, 190),
          new CylinderGeometry(15, 17, 24, 28).translate(s * 262, 12, -240),
        ]),
      ]),
    [],
  );
  return (
    <>
      <mesh geometry={shell}>
        <Material
          preset="absWhite"
          color="#eef1f2"
          roughness={0.28}
          clearcoat={0.6}
          clip
          cutColor="#e6cf8c"
        />
      </mesh>
      <mesh geometry={gasket}>
        <Material preset="siliconeRubber" color="#c9cdce" clip cutColor="#8f9496" />
      </mesh>
      <mesh geometry={metal}>
        <Material preset="absDark" color="#33373c" clip />
      </mesh>
    </>
  );
}

function roundedAt(w: number, y0: number, y1: number, r: number): Shape {
  const s = new Shape();
  addRoundedRect(s, w, y1 - y0, r, 0, (y0 + y1) / 2);
  return s;
}

/** Door in the frame of its hinge: x from 0 to the handle side, z outwards. */
function Door() {
  const panel = useDisposable(
    () => extrudeAlongZ(roundedAt(W - 2, 78, H, 14), 50, 7).translate(W / 2 - 6, 0, 26),
    [],
  );
  const liner = useDisposable(() => {
    const x = W / 2 - 6;
    const frame = withHole(roundedAt(430, 130, 1370, 16), 392, 160, 1345, 12);
    const racks = [250, 560, 860].flatMap((y) => [
      boxBetween([x - 197, y, -72], [x + 197, y + 5, 0]),
      boxBetween([x - 197, y, -76], [x + 197, y + 62, -72]),
    ]);
    return mergeAll([extrudeAlongZ(frame, 26, 4).translate(x, 0, -12), ...racks]);
  }, []);
  const handle = useDisposable(
    () =>
      mergeAll([
        tube(
          roundedPath(
            [
              [W - 44, 830, 48],
              [W - 44, 830, 84],
              [W - 44, 1130, 84],
              [W - 44, 1130, 48],
            ],
            16,
          ),
          8,
          { radial: 16, segments: 60 },
        ),
      ]),
    [],
  );
  const bottle = (r: number, h: number, x: number, y: number) =>
    lathe(
      [
        [0, 0],
        [r - 3, 0],
        [r, 4],
        [r, h * 0.62],
        [r * 0.42, h * 0.84],
        [r * 0.38, h * 0.93],
        [0, h * 0.93],
      ],
      28,
    ).translate(x, y, -38);
  const bottles = useDisposable(
    () => mergeAll([bottle(31, 285, 120, 255), bottle(31, 285, 195, 255)]),
    [],
  );
  const caps = useDisposable(
    () =>
      mergeAll([
        ...[120, 195].map((x) =>
          new CylinderGeometry(14, 14, 24, 24).translate(x, 255 + 285 * 0.94, -38),
        ),
        new CylinderGeometry(27, 27, 14, 28).translate(170, 565 + 88, -38),
        new CylinderGeometry(27, 27, 14, 28).translate(330, 865 + 88, -38),
      ]),
    [],
  );
  const jars = useDisposable(
    () =>
      mergeAll(
        (
          [
            [170, 565],
            [330, 865],
          ] as const
        ).map(([x, y]) => new CylinderGeometry(29, 29, 82, 28).translate(x, y + 41, -38)),
      ),
    [],
  );
  return (
    <group>
      <mesh geometry={panel}>
        <Material
          preset="absWhite"
          color="#f1f4f5"
          roughness={0.24}
          clearcoat={0.8}
          clip
          cutColor="#e6cf8c"
        />
      </mesh>
      <mesh geometry={liner}>
        <Material preset="absWhite" color="#e4eaec" roughness={0.4} clip cutColor="#b9c4c8" />
      </mesh>
      <mesh geometry={handle}>
        <Material preset="chrome" color="#cfd4d8" roughness={0.2} clip />
      </mesh>
      <mesh geometry={bottles}>
        <Material
          color="#4f9f76"
          roughness={0.12}
          clearcoat={0.8}
          transparent
          opacity={0.72}
          clip
        />
      </mesh>
      <mesh geometry={jars}>
        <Material color="#c4582c" roughness={0.2} clearcoat={0.8} clip />
      </mesh>
      <mesh geometry={caps}>
        <Material preset="absRed" color="#a92b25" clip />
      </mesh>
    </group>
  );
}

/** Freezer box: folded aluminium sheet with the channels of the refrigerant blown in it. */
function Evaporator({ running }: { running: boolean }) {
  const box = useDisposable(() => {
    const y = (FZ.y0 + FZ.y1) / 2;
    const h = FZ.y1 - FZ.y0;
    const ring = new Shape();
    addRoundedRect(ring, FZ.x * 2, h, 16, 0, y);
    const hole = new Path();
    addRoundedRect(hole, FZ.x * 2 - 4, h - 4, 14, 0, y, true);
    ring.holes.push(hole);
    const back = new Shape();
    addRoundedRect(back, FZ.x * 2 - 3, h - 3, 14, 0, y);
    return mergeAll([slab(ring, FZ.z0, FZ.z1), slab(back, FZ.z0, FZ.z0 + 2)]);
  }, []);
  const channels = useDisposable(() => tube(roundedPath(EVAPORATOR, 20), 4.4, { radial: 6 }), []);
  const flap = useDisposable(
    () =>
      extrudeAlongZ(roundedRectShape(FZ.x * 2 - 4, FZ.y1 - FZ.y0 - 6, 12), 9, 3).translate(
        0,
        (FZ.y0 + FZ.y1) / 2,
        FZ.z1 + 6,
      ),
    [],
  );
  return (
    <group>
      <mesh geometry={box} userData={{ noShadow: true }}>
        <Material
          preset="brushedAluminum"
          color="#dbe6ec"
          metalness={0.35}
          roughness={0.5}
          clip
          cutColor="#aebac2"
        />
      </mesh>
      <mesh geometry={channels}>
        <Material preset="brushedAluminum" color="#c7d6df" metalness={0.35} roughness={0.45} clip />
      </mesh>
      <mesh geometry={flap}>
        <Material
          color="#d3e8f2"
          roughness={0.2}
          clearcoat={0.6}
          transparent
          opacity={0.55}
          clip
          cutColor="#a9c9d8"
        />
      </mesh>
      <PulseFlow
        points={EVAPORATOR}
        bend={20}
        colors={[
          [0, ICY],
          [0.25, COLD],
          [1, COLD],
        ]}
        radius={7}
        spacing={62}
        speed={170}
        active={running}
        xray
        clip
      />
      <Anchor name="evaporador" position={[-40, FZ.y0 + 10, FZ.z1 + 8]} />
    </group>
  );
}

function ThermostatHousing({
  lit,
  noise,
}: {
  lit: boolean;
  noise: ReturnType<typeof getNoiseTexture>;
}) {
  const housing = useDisposable(
    () =>
      roundedBox(92, 40, 210, 12, 5)
        .rotateZ(-Math.PI / 2)
        .translate(-240, 1142, 70),
    [],
  );
  const knob = useDisposable(
    () =>
      mergeAll([
        lathe(
          [
            [0, 0],
            [25, 0],
            [26, 2],
            [24, 10],
            [0, 11],
          ],
          48,
        ),
        roundedBox(9, 21, 46, 4, 2),
      ])
        .rotateZ(-Math.PI / 2)
        .translate(-201, 1142, 128),
    [],
  );
  const sensor = useDisposable(
    () =>
      tube(
        smoothPath([
          [-215, 1185, 150],
          [-205, 1200, 120],
          [-207, 1209, 60],
          [-207, 1209, -60],
        ]),
        1.4,
        { radial: 8 },
      ),
    [],
  );
  const print = useCanvasTexture(
    (ctx, w, h) => {
      ctx.translate(w / 2, h / 2);
      ctx.fillStyle = '#24506b';
      for (let i = 0; i < 7; i++) {
        const a = (-120 + i * 40) * (Math.PI / 180);
        fitText(ctx, String(i), Math.sin(a) * w * 0.41, -Math.cos(a) * h * 0.41, 60, 54, {
          weight: 700,
          family: FONT_SANS,
        });
      }
    },
    'geladeira-termostato',
    { width: 384, height: 384, fonts: [`700 40px ${FONT_SANS}`] },
  );
  return (
    <group>
      <mesh geometry={housing}>
        <Material preset="absWhite" color="#f4f6f6" roughness={0.4} clip />
      </mesh>
      <mesh geometry={knob}>
        <Material preset="absGray" color="#3f7f9f" roughness={0.35} roughnessMap={noise} clip />
      </mesh>
      <Decal
        map={print}
        width={82}
        height={82}
        position={[-199.6, 1142, 128]}
        rotation={[0, Math.PI / 2, 0]}
        clip
      />
      <mesh geometry={sensor}>
        <Material preset="copper" clip />
      </mesh>
      {/* Lamp behind its lens. */}
      <mesh position={[-198, 1142, 26]} scale={[0.55, 1, 1.35]}>
        <sphereGeometry args={[30, 32, 20]} />
        <Material
          color="#fff6dc"
          roughness={0.3}
          clip
          cutColor="#e8dfc4"
          {...emission('#ffdf9a', lit ? 1 : 0, 110)}
        />
      </mesh>
      <GlowSprite
        color="#ffe2a6"
        intensity={lit ? 0.75 : 0}
        size={260}
        position={[-170, 1142, 26]}
      />
      <pointLight
        position={[-120, 1130, 60]}
        color="#ffe6b8"
        intensity={lit ? 1.6 : 0}
        distance={1300}
        decay={0}
      />
      <Anchor name="termostato" position={[-180, 1142, 128]} />
      <Anchor name="lampada" position={[-182, 1142, 26]} />
    </group>
  );
}

function Shelves() {
  const HEIGHTS = [900, 680, 470];
  const glass = useDisposable(
    () =>
      mergeAll([
        ...HEIGHTS.map((y) => boxBetween([-234, y, -210], [234, y + 5, 165])),
        boxBetween([-234, 312, -8], [234, 317, 190]),
      ]),
    [],
  );
  const trims = useDisposable(
    () =>
      mergeAll([
        ...HEIGHTS.map((y) => roundedBox(474, 18, 14, 4, 2).translate(0, y - 7, 169)),
        roundedBox(474, 18, 14, 4, 2).translate(0, 305, 194),
        ...HEIGHTS.flatMap((y) =>
          [-1, 1].map((s) => boxBetween([s * 236 - 3, y - 8, -205], [s * 236 + 3, y, 160])),
        ),
      ]),
    [],
  );
  const drawer = useDisposable(() => {
    const ring = new Shape();
    addRoundedRect(ring, 452, 196, 12);
    const hole = new Path();
    addRoundedRect(hole, 444, 210, 8, 0, 9, true);
    return mergeAll([
      boxBetween([-226, 92, 0], [226, 96, 196]),
      boxBetween([-226, 92, 0], [-222, 288, 196]),
      boxBetween([222, 92, 0], [226, 288, 196]),
      boxBetween([-226, 92, 0], [226, 288, 4]),
      roundedBox(456, 202, 10, 4, 2).translate(0, 90, 202),
    ]);
  }, []);
  const apples = useDisposable(
    () =>
      mergeAll(
        (
          [
            [-170, 60],
            [-95, 90],
            [-130, 145],
            [-20, 70],
            [60, 120],
            [140, 70],
          ] as const
        ).map(([x, z]) => new SphereGeometry(36, 20, 14).scale(1, 0.9, 1).translate(x, 130, z)),
      ),
    [],
  );
  const pot = useDisposable(
    () =>
      mergeAll([
        lathe(
          [
            [0, 0],
            [84, 0],
            [92, 8],
            [92, 92],
            [96, 95],
            [94, 100],
            [60, 112],
            [0, 118],
          ],
          48,
        ),
        lathe(
          [
            [0, 116],
            [8, 116],
            [8, 126],
            [18, 130],
            [18, 138],
            [0, 140],
          ],
          28,
        ),
      ]).translate(-95, 685, -10),
    [],
  );
  const boxes = useDisposable(
    () =>
      mergeAll([
        roundedBox(150, 58, 110, 14, 4).translate(-120, 475, 60),
        roundedBox(66, 175, 66, 4, 2).translate(-175, 905, 30),
        roundedBox(66, 175, 66, 4, 2).translate(-90, 905, 20),
        roundedBox(150, 70, 110, 14, 4).translate(110, 905, 30),
      ]),
    [],
  );
  const glassLook = {
    color: '#bfe0dc',
    roughness: 0.08,
    transparent: true,
    opacity: 0.38,
  } as const;
  return (
    <group>
      <mesh geometry={pot}>
        <Material preset="steel" color="#c7cbce" roughness={0.22} clip />
      </mesh>
      <mesh geometry={boxes}>
        <Material preset="absWhite" color="#8fb7d0" roughness={0.35} clip cutColor="#e9eef0" />
      </mesh>
      <mesh geometry={apples}>
        <Material color="#b5261f" roughness={0.25} clearcoat={0.6} clip cutColor="#f1e6b8" />
      </mesh>
      <mesh geometry={glass} userData={{ noShadow: true }}>
        <Material {...glassLook} clip cutColor="#5fa79b" />
      </mesh>
      <mesh geometry={trims}>
        <Material preset="absWhite" color="#dfe7ea" clip />
      </mesh>
      <mesh geometry={drawer} userData={{ noShadow: true }}>
        <Material {...glassLook} color="#cfe6ee" opacity={0.42} clip cutColor="#9fc0cc" />
      </mesh>
    </group>
  );
}

/** Condenser grid, filter drier, capillary and return line. */
function Condenser({ running }: { running: boolean }) {
  const grid = useDisposable(() => {
    const bend = 32;
    const parts = Array.from({ length: PASSES }, (_, i) => {
      const y = PASS_Y(i);
      const s = i % 2 === 0 ? 1 : -1;
      const pieces = [
        rod([-(PASS_X - bend), y, GRID_Z], [PASS_X - bend, y, GRID_Z], 3.2, 10, true),
      ];
      if (i < PASSES - 1)
        pieces.push(
          new TorusGeometry(bend, 3.2, 8, 12, Math.PI)
            .rotateZ((-s * Math.PI) / 2)
            .translate(s * (PASS_X - bend), y - bend, GRID_Z),
        );
      return pieces;
    }).flat();
    const feed = tube(
      roundedPath([...CONDENSER.slice(0, 5), [-(PASS_X - bend), PASS_Y(0), GRID_Z] as Vec3], 14),
      3.2,
      { radial: 10, segments: 160 },
    );
    const out = tube(
      roundedPath(
        [
          [-(PASS_X - bend), PASS_Y(PASSES - 1), GRID_Z],
          [-205, PASS_Y(PASSES - 1), GRID_Z],
          [-205, FILTER_Y[1], GRID_Z],
        ],
        8,
      ),
      3.2,
      { radial: 10, segments: 24 },
    );
    const brackets = [-180, 180].flatMap((x) =>
      [1300, 420].map((y) => boxBetween([x - 9, y - 6, GRID_Z], [x + 9, y + 6, Z_BACK])),
    );
    return mergeAll([...parts, feed, out, ...brackets]);
  }, []);
  const wires = useDisposable(() => {
    const top = PASS_Y(0) + 12;
    const bottom = PASS_Y(PASSES - 1) - 12;
    return mergeAll(
      Array.from({ length: 33 }, (_, i) => -200 + i * 12.5).flatMap((x) =>
        [-4.2, 4.2].map((dz) => rod([x, bottom, GRID_Z + dz], [x, top, GRID_Z + dz], 1, 5, true)),
      ),
    );
  }, []);
  const filter = useDisposable(() => {
    const [y0, y1] = FILTER_Y;
    return lathe(
      [
        [2.6, y0 - 10],
        [3.4, y0 - 8],
        [9.5, y0 + 6],
        [10, y0 + 12],
        [10, y1 - 14],
        [9, y1 - 6],
        [4.2, y1 + 4],
        [4.2, y1 + 10],
      ],
      32,
    ).translate(-205, 0, GRID_Z);
  }, []);
  const lines = useDisposable(() => {
    const coil = tube(new HelixCurve(26, 5, 4), 1.3, { radial: 6, segments: 120 })
      .rotateX(Math.PI / 2)
      .translate(CAP_COIL[0], CAP_COIL[1], CAP_COIL[2] - 10);
    return mergeAll([
      coil,
      tube(roundedPath(CAPILLARY, 14), 1.3, { radial: 6, segments: 160 }),
      tube(roundedPath(RETURN, 16), 4, { radial: 10, segments: 140 }),
    ]);
  }, []);
  const total: [number, string][] = [
    [0, HOT],
    [0.3, HOT],
    [0.9, WARM],
    [1, WARM],
  ];
  return (
    <group>
      <mesh geometry={grid}>
        <Material preset="absBlack" color="#17181a" roughness={0.42} clearcoat={0.3} clip />
      </mesh>
      <mesh geometry={wires}>
        <Material preset="absBlack" color="#1d1e21" roughness={0.45} clip />
      </mesh>
      <mesh geometry={filter}>
        <Material preset="copper" clip />
      </mesh>
      <mesh geometry={lines}>
        <Material preset="copper" color="#d08a63" clip />
      </mesh>
      <PulseFlow
        points={CONDENSER}
        bend={32}
        colors={total}
        radius={7.5}
        spacing={74}
        speed={170}
        active={running}
        xray
        clip
      />
      <PulseFlow
        points={CAPILLARY}
        bend={14}
        colors={[
          [0, WARM],
          [0.5, '#c9b7a8'],
          [1, ICY],
        ]}
        radius={4}
        spacing={40}
        speed={300}
        active={running}
        xray
        clip
      />
      <PulseFlow
        points={RETURN}
        bend={16}
        colors={[
          [0, COLD],
          [1, '#5a86d8'],
        ]}
        radius={7}
        spacing={62}
        speed={170}
        active={running}
        xray
        clip
      />
      <Anchor name="condensador" position={[-12, 1050, GRID_Z]} />
      <Anchor name="filtro" position={[-205, 252, GRID_Z - 8]} />
      <Anchor name="capilar" position={[-60, 700, GRID_Z + 12]} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Compressor: long axis along X, terminals at +X, base at y = 0.       */
/* ------------------------------------------------------------------ */

const SHELL_RZ = 0.8;
const SHAFT_X = 10;
const CRANK = 8;
const ROD = 38;
const BORE_Y = 122;

interface CompressorProps {
  running: boolean;
  protector: boolean;
  temperature: number;
  heatView: boolean;
  alone?: boolean;
}

function statorOutline(): Shape {
  const shape = polygon(new Shape(), chamferedSquare(49, 21));
  const hole: Pt[] = [];
  const n = 24;
  const pitch = TAU / n;
  for (let i = 0; i < n; i++) {
    const c = i * pitch;
    hole.push(...arc(27, c - pitch * 0.36, c + pitch * 0.36, 2));
    hole.push(...arc(37, c + pitch * 0.32, c + pitch * 0.68, 2));
  }
  shape.holes.push(polygon(new Path(), hole.reverse()));
  return shape;
}

function Compressor({ running, protector, temperature, heatView, alone = false }: CompressorProps) {
  const reduced = useReducedMotion();
  const rotor = useRef<Group>(null);
  const piston = useRef<Group>(null);
  const link = useRef<Group>(null);
  const disc = useRef<Group>(null);
  const angle = useRef(0.7);

  const pose = () => {
    const a = angle.current;
    const px = SHAFT_X + CRANK * Math.cos(a);
    const pz = -CRANK * Math.sin(a);
    const x = px - Math.sqrt(ROD * ROD - pz * pz);
    if (rotor.current) rotor.current.rotation.y = a;
    if (piston.current) piston.current.position.x = x;
    if (link.current) {
      link.current.position.x = x;
      link.current.rotation.y = Math.atan2(-pz, px - x);
    }
  };
  useFrame((_, dt) => {
    if (running) angle.current += Math.min(dt, 0.05) * TAU * (reduced ? 0.15 : 1.6);
    pose();
  });
  useSmooth([protector ? 1 : 0], ([open = 0]) => {
    if (disc.current) disc.current.scale.x = 1 - 2 * open;
  });

  const lower = useDisposable(
    () =>
      lathe(
        shellProfile(
          [
            [0, 12],
            [48, 12],
            [68, 16],
            [80, 25],
            [86, 38],
            [88, 54],
            [88, 88],
          ],
          3.2,
        ),
        72,
      ).scale(1, 1, SHELL_RZ),
    [],
  );
  const upper = useDisposable(
    () =>
      lathe(
        shellProfile(
          [
            [90.5, 84],
            [90.5, 92],
            [88, 95],
            [87, 114],
            [82, 134],
            [70, 150],
            [50, 160],
            [26, 164],
            [0, 165],
          ],
          3.2,
        ),
        72,
      ).scale(1, 1, SHELL_RZ),
    [],
  );
  const plate = useDisposable(() => {
    const shape = roundedRectShape(178, 128, 16);
    for (const x of [-74, 74])
      for (const z of [-50, 50]) shape.holes.push(circle(new Path(), 9, x, z, 20));
    return extrudeUp(shape, 3.5, 0.8).translate(0, 10, 0);
  }, []);
  const feet = useDisposable(
    () =>
      mergeAll(
        [-74, 74].flatMap((x) =>
          [-50, 50].map((z) =>
            lathe(
              [
                [4, 0],
                [12, 0],
                [13, 2],
                [13, 9],
                [9, 10],
                [9, 14],
                [12, 15],
                [11, 20],
                [4, 20],
                [4, 0],
              ],
              24,
            ).translate(x, 0, z),
          ),
        ),
      ),
    [],
  );

  // Motor and pump.
  const stator = useDisposable(
    () => extrudeY(statorOutline(), 34, 74).translate(SHAFT_X, 0, 0),
    [],
  );
  const coils = useDisposable(() => {
    const ring = (y: number, h: number) => {
      const profile: [number, number][] = [
        [29, y],
        [40, y],
        [43, y + h * 0.3],
        [42, y + h * 0.75],
        [37, y + h],
        [31, y + h * 0.9],
        [29, y],
      ];
      return lathe(profile, 48).translate(SHAFT_X, 0, 0);
    };
    const slots = Array.from({ length: 24 }, (_, i) => {
      const a = ((i + 0.5) / 24) * TAU;
      return new BoxGeometry(7, 40, 2.6).translate(32.5, 54, 0).rotateY(a).translate(SHAFT_X, 0, 0);
    });
    return mergeAll([ring(74, 13), ring(21, 13), ...slots]);
  }, []);
  const lacing = useDisposable(
    () =>
      mergeAll(
        Array.from({ length: 16 }, (_, i) => {
          const a = (i / 16) * TAU;
          return new TorusGeometry(8.2, 0.7, 5, 14)
            .scale(1, 1, 1)
            .translate(36, 80, 0)
            .rotateY(a)
            .translate(SHAFT_X, 0, 0);
        }),
      ),
    [],
  );
  const springs = useDisposable(
    () =>
      mergeAll(
        [-1, 1].flatMap((sx) =>
          [-1, 1].map((sz) =>
            tube(new HelixCurve(5, 3.6, 5), 0.9, { radial: 5, segments: 80 }).translate(
              SHAFT_X + sx * 32,
              16,
              sz * 32,
            ),
          ),
        ),
      ),
    [],
  );
  const block = useDisposable(() => {
    const base = polygon(new Shape(), chamferedSquare(44, 20));
    base.holes.push(circle(new Path(), 8.2));
    const boss = new Shape();
    boss.absarc(0, 0, 15, 0, TAU, false);
    boss.holes.push(circle(new Path(), 8.2));
    // Cylinder with its bore, along X.
    const ring = roundedRectShape(38, 36, 7);
    ring.holes.push(circle(new Path(), 11.6));
    return mergeAll([
      extrudeY(base, 92, 102, { bevel: 1.5 }).translate(SHAFT_X, 0, 0),
      extrudeY(boss, 80, 92).translate(SHAFT_X, 0, 0),
      extrudeAlongZ(ring, 44, 1.5)
        .rotateY(Math.PI / 2)
        .translate(-44, BORE_Y, 0),
      boxBetween([-64, 100, -15], [-24, 106, 15]),
    ]);
  }, []);
  const head = useDisposable(
    () =>
      mergeAll([
        extrudeAlongZ(roundedRectShape(38, 36, 7), 7, 1.2)
          .rotateY(Math.PI / 2)
          .translate(-70, BORE_Y, 0),
        ...[-13, 13].flatMap((z) =>
          [-12, 12].map((y) =>
            new CylinderGeometry(3, 3, 3, 6).rotateZ(Math.PI / 2).translate(-75, BORE_Y + y, z),
          ),
        ),
      ]),
    [],
  );
  const muffler = useDisposable(
    () =>
      tube(
        smoothPath([
          [-66, 138, -8],
          [-52, 146, -20],
          [-20, 144, -34],
          [10, 134, -46],
          [24, 112, -56],
          [25, 70, -56],
          [25, 60, -60],
        ]),
        2.2,
        { radial: 8, segments: 60 },
      ),
    [],
  );
  const shaft = useDisposable(
    () =>
      mergeAll([
        new CylinderGeometry(8, 8, 82, 28).translate(0, 63, 0),
        // Counterweight and eccentric pin.
        lathe(
          [
            [0, 103],
            [19, 103],
            [20, 104],
            [20, 110],
            [19, 111],
            [0, 111],
          ],
          36,
        ),
        new CylinderGeometry(6.5, 6.5, 20, 24).translate(CRANK, 121, 0),
      ]),
    [],
  );
  const rotorBody = useDisposable(
    () => new CylinderGeometry(26.2, 26.2, 42, 48).translate(0, 54, 0),
    [],
  );
  const cage = useDisposable(() => {
    const ring = (y: number) => new CylinderGeometry(25.4, 25.4, 5, 40).translate(0, y, 0);
    const bars = Array.from({ length: 28 }, (_, i) => {
      const a = (i / 28) * TAU;
      return rod(
        [25.6 * Math.cos(a), 32, 25.6 * Math.sin(a)],
        [25.6 * Math.cos(a + 0.16), 76, 25.6 * Math.sin(a + 0.16)],
        1.1,
        6,
        true,
      );
    });
    return mergeAll([ring(31), ring(77), ...bars]);
  }, []);
  const pistonBody = useDisposable(
    () =>
      lathe(
        [
          [0, -9],
          [10.6, -9],
          [11.3, -8],
          [11.3, 5],
          [11.3, 9],
          [8.5, 9],
          [8.5, -3],
          [0, -3],
        ],
        36,
      ).rotateZ(-Math.PI / 2),
    [],
  );
  const rodBody = useDisposable(() => {
    const eye = (r: number, hole: number, x: number, h: number) => {
      const s = circle(new Shape(), r, x, 0, 28);
      s.holes.push(circle(new Path(), hole, x, 0, 24));
      return extrudeY(s, -h / 2, h / 2);
    };
    return mergeAll([
      eye(6, 2.5, 0, 8),
      eye(10.5, 6.6, ROD, 9),
      boxBetween([4.5, -2.6, -3], [ROD - 9, 2.6, 3]),
    ]);
  }, []);

  // Pipes on the shell.
  const pipes = useDisposable(() => {
    const local = ([x, y, z]: Vec3): Vec3 => [-(z - COMP[2]), y - COMP[1], x - COMP[0]];
    const d = local(DISCHARGE);
    const s = local(SUCTION);
    // Alone, the pipes come out on the side that faces the camera.
    const k = alone ? -1 : 1;
    return mergeAll([
      rod([d[0], d[1], -56 * k], [d[0], d[1], d[2] * k], 3.6, 14),
      rod([d[0], d[1], -64 * k], [d[0], d[1], -74 * k], 6, 16),
      rod([s[0], s[1], -52 * k], [s[0], s[1], s[2] * k], 4.6, 14),
      rod([s[0], s[1], -58 * k], [s[0], s[1], -72 * k], 7.4, 16),
      // Pinched process tube.
      tube(
        roundedPath(
          [
            [-54, 60, 44 * k],
            [-60, 60, 72 * k],
            [-60, 104, 76 * k],
          ],
          8,
        ),
        3.2,
        { radial: 12, segments: 30 },
      ),
      new BoxGeometry(8, 12, 1.6).translate(-60, 108, 76 * k),
    ]);
  }, [alone]);

  // Hermetic terminal and what plugs on it.
  const fence = useDisposable(
    () =>
      mergeAll([
        lathe(
          [
            [0, 78],
            [25, 78],
            [25, 89],
            [23.6, 90.4],
            [0, 90.4],
          ],
          48,
        )
          .rotateZ(-Math.PI / 2)
          .translate(0, PIN_Y, 0),
        // Bracket that holds the protector and the cover.
        boxBetween([84, 34, -22], [96, 36, 22]),
        boxBetween([94, 34, -22], [96, 40, 22]),
        boxBetween([82, 33, -26], [92, 36, -20]),
      ]),
    [],
  );
  const beads = useDisposable(
    () =>
      mergeAll(
        PINS.map(({ y, z }) =>
          lathe(
            [
              [0, 89],
              [5.2, 89],
              [4.4, 92.4],
              [2, 93.4],
              [0, 93.4],
            ],
            24,
          )
            .rotateZ(-Math.PI / 2)
            .translate(0, y, z),
        ),
      ),
    [],
  );
  const pins = useDisposable(
    () =>
      mergeAll(
        PINS.map(({ y, z }) =>
          new CylinderGeometry(1.8, 1.8, 17, 16).rotateZ(Math.PI / 2).translate(97.5, y, z),
        ),
      ),
    [],
  );
  const letters = useCanvasTexture(
    (ctx, w, h) => {
      const px = w / 50;
      ctx.fillStyle = '#ffffff';
      const spots: Record<string, [number, number]> = {
        C: [-10, -10],
        S: [-9.5, 17],
        R: [9.5, 17],
      };
      for (const [t, [x, y]] of Object.entries(spots))
        fitText(ctx, t, w / 2 + x * px, h / 2 + y * px, 12 * px, 9.5 * px, {
          weight: 800,
          family: FONT_SANS,
        });
    },
    'compressor-csr',
    { width: 384, height: 384, fonts: [`800 40px ${FONT_SANS}`] },
  );
  const relayPrint = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#23303a';
      fitText(ctx, 'RELÉ PTC', w / 2, h * 0.3, w * 0.86, h * 0.3, { weight: 800 });
      fitText(ctx, 'S', w * 0.2, h * 0.74, w * 0.2, h * 0.32, { weight: 800 });
      fitText(ctx, 'R', w * 0.8, h * 0.74, w * 0.2, h * 0.32, { weight: 800 });
    },
    'compressor-ptc',
    { width: 384, height: 256, fonts: [`800 40px ${FONT_SANS}`] },
  );
  const relay = useDisposable(
    () =>
      roundedBox(27, 20, 42, 4, 1.4)
        .rotateZ(-Math.PI / 2)
        .translate(94.5, 57.5, 0),
    [],
  );
  const tabs = useDisposable(
    () =>
      mergeAll([
        boxBetween([112, 47, 21], [113, 53.3, 30]),
        boxBetween([102, 47, -30], [103, 53.3, -21]),
        boxBetween([103, 86, -24], [104, 92.3, -13]),
      ]),
    [],
  );
  const guard = useDisposable(
    () =>
      lathe(
        [
          [0, 0],
          [14, 0],
          [14.5, 0.6],
          [14.5, 13],
          [13.6, 14],
          [11.6, 14],
          [11.6, 4],
          [0, 4],
        ],
        40,
      )
        .rotateZ(-Math.PI / 2)
        .translate(94.5, 88, 0),
    [],
  );
  const bimetal = useDisposable(
    () =>
      lathe(
        [
          [0, 2.6],
          [5, 2],
          [10.4, 0],
          [10.4, -0.8],
          [5, 1.2],
          [0, 1.8],
        ],
        36,
      ).rotateZ(-Math.PI / 2),
    [],
  );
  const contacts = useDisposable(
    () =>
      mergeAll(
        [-1, 1].map((s) =>
          new CylinderGeometry(1.8, 1.8, 2.6, 16).rotateZ(Math.PI / 2).translate(100, 88, s * 7.4),
        ),
      ),
    [],
  );
  const clip = useDisposable(
    () =>
      tube(
        roundedPath(
          [
            [90, 104, -22],
            [113, 104, -16],
            [113, 104, 16],
            [90, 104, 22],
          ],
          6,
        ),
        0.9,
        { radial: 8, segments: 50 },
      ),
    [],
  );
  const cableA = useDisposable(
    () =>
      tube(
        smoothPath([
          [103.5, 89, -23],
          [104, 88, -40],
          [100, 60, -54],
          [98, 20, -60],
          [104, 3, -72],
          [126, 3, -92],
        ]),
        1.6,
        { radial: 8 },
      ),
    [],
  );
  const cableB = useDisposable(
    () =>
      tube(
        smoothPath([
          [102.5, 50, -29],
          [104, 46, -40],
          [102, 22, -50],
          [110, 3, -62],
          [132, 3, -84],
        ]),
        1.6,
        { radial: 8 },
      ),
    [],
  );

  const tint = heatColor(temperature);
  const shell = heatView
    ? ({
        color: tint,
        roughness: 0.55,
        metalness: 0.1,
        emissive: tint,
        emissiveIntensity: 0.35,
      } as const)
    : ({ preset: 'absBlack', color: '#1b1c1f', roughness: 0.34, clearcoat: 0.5 } as const);

  return (
    <group>
      <mesh geometry={plate}>
        <Material preset="zinc" color="#3a3d41" roughness={0.5} clip />
      </mesh>
      <mesh geometry={feet}>
        <Material preset="rubber" color="#24262a" clip />
      </mesh>
      <mesh geometry={lower}>
        <Material {...shell} clip cutColor="#9a9da1" />
      </mesh>
      <Explode offset={[0, alone ? 190 : 210, 0]}>
        <mesh geometry={upper}>
          <Material {...shell} clip cutColor="#9a9da1" />
        </mesh>
        <Anchor name="carcaca" position={[30, 156, 30]} />
      </Explode>
      <mesh geometry={pipes}>
        <Material preset="copper" clip />
      </mesh>
      <Anchor name="descarga" position={[24, 60, alone ? 84 : -84]} />
      <Anchor name="succao" position={[-28, 110, alone ? 86 : -86]} />

      <Explode offset={[0, 82, 0]}>
        <mesh geometry={springs}>
          <Material preset="steel" clip />
        </mesh>
        <mesh geometry={stator}>
          <Material preset="siliconSteel" color="#8b8f94" clip cutColor="#75797e" />
        </mesh>
        <mesh geometry={coils}>
          <Material preset="magnetWire" clip cutColor="#a24f27" />
        </mesh>
        <mesh geometry={lacing}>
          <Material preset="paper" color="#efe8d2" clip />
        </mesh>
        <mesh geometry={block}>
          <Material preset="steel" color="#6d7277" roughness={0.6} clip cutColor="#8f9499" />
        </mesh>
        <mesh geometry={head}>
          <Material preset="steel" color="#a5a9ad" roughness={0.45} clip />
        </mesh>
        <mesh geometry={muffler}>
          <Material preset="copper" />
        </mesh>
        <group ref={rotor} position={[SHAFT_X, 0, 0]}>
          <mesh geometry={shaft}>
            <Material preset="steel" color="#c9cccf" roughness={0.2} />
          </mesh>
          <mesh geometry={rotorBody}>
            <Material preset="siliconSteel" color="#7f8388" />
          </mesh>
          <mesh geometry={cage}>
            <Material preset="aluminum" />
          </mesh>
        </group>
        <group ref={piston} position={[-28, BORE_Y, 0]}>
          <mesh geometry={pistonBody}>
            <Material preset="brass" color="#d9c08a" roughness={0.25} side={DoubleSide} />
          </mesh>
        </group>
        <group ref={link} position={[-28, BORE_Y, 0]}>
          <mesh geometry={rodBody}>
            <Material preset="aluminum" color="#b9c4cc" />
          </mesh>
        </group>
        <Anchor name="bobinas" position={[46, 82, 24]} />
        <Anchor name="pistao" position={[-46, BORE_Y + 16, 14]} />
      </Explode>

      {/* Terminals: C on top, S and R below. */}
      <mesh geometry={fence}>
        <Material preset="steel" color="#4a4e53" roughness={0.45} />
      </mesh>
      <group>
        <mesh geometry={beads}>
          <Material preset="glass" transmission={0} color="#3f8f8a" roughness={0.15} />
        </mesh>
        <mesh geometry={pins}>
          <Material preset="tin" />
        </mesh>
        <Decal
          map={letters}
          width={50}
          height={50}
          position={[90.7, PIN_Y, 0]}
          rotation={[0, Math.PI / 2, 0]}
        />
        <Anchor name="pinos" position={[104, PIN_Y - 7, 9.5]} />
      </group>
      <Explode offset={[62, -8, 0]}>
        <mesh geometry={relay}>
          <Material preset="absWhite" color="#d8dcda" roughness={0.5} />
        </mesh>
        <Decal
          map={relayPrint}
          width={34}
          height={22}
          position={[114.7, 57.5, 0]}
          rotation={[0, Math.PI / 2, 0]}
        />
        <mesh geometry={cableB}>
          <Material preset="pvc" color="#2a62c9" />
        </mesh>
        <Anchor name="rele" position={[114, 50, 12]} />
      </Explode>
      <Explode offset={[62, 34, 0]}>
        <mesh geometry={guard}>
          <Material preset="pbtBlack" color="#26282c" side={DoubleSide} />
        </mesh>
        <mesh geometry={contacts}>
          <Material preset="nickel" color="#f0ede4" roughness={0.15} />
        </mesh>
        <group ref={disc} position={[103.4, 88, 0]}>
          <mesh geometry={bimetal}>
            <Material
              preset="brass"
              color={protector ? '#ff7a33' : '#cfa45a'}
              side={DoubleSide}
              roughness={0.3}
            />
          </mesh>
        </group>
        <mesh geometry={cableA}>
          <Material preset="pvc" color="#6b3a1e" />
        </mesh>
        <Anchor name="protetor" position={[109, 96, 8]} />
      </Explode>
      <Explode offset={[62, 8, 0]}>
        <mesh geometry={tabs}>
          <Material preset="brass" />
        </mesh>
      </Explode>
      <Explode offset={[86, 40, 0]}>
        <mesh geometry={clip}>
          <Material preset="steel" color="#c3c6c9" />
        </mesh>
      </Explode>
    </group>
  );
}
