/* eslint-disable react-hooks/immutability -- React Three Fiber mutates three.js objects every frame; these React Compiler rules do not apply here (the compiler is not used). */
/**
 * Top-load washing machine as sold in Brazil (about 11 kg, 127 V): steel
 * cabinet with lid and rear console, plastic tub hanging from four rods,
 * perforated steel basket with the agitator, and everything the board
 * commands: double inlet valve, pressure switch with its hose and air
 * chamber, drain pump, capacitor motor with belt and pulleys, and lid lock.
 * Sizes from typical machines (560 × 600 × 1040 mm, tub Ø 450 mm, basket
 * Ø 400 mm, inlet thread 3/4", drain hose Ø 28 mm); no brand.
 *
 * Layout: the shaft of the basket is Y at the centre; valve, board and
 * pressure switch sit in the console at the back; motor on the right, pump
 * on the left. The cut opens cabinet, tub, basket and water through the
 * shaft and turns the console cover to glass; the components stay whole.
 */
import { useFrame } from '@react-three/fiber';
import { useRef, type ReactNode } from 'react';
import {
  BoxGeometry,
  CylinderGeometry,
  DoubleSide,
  Path,
  Shape,
  TorusGeometry,
  type BufferGeometry,
  type Group,
} from 'three';
import { formatNumber } from '../core/format';
import { useReducedMotion } from '../core/motion';
import { Anchor, Explode, useView } from '../core/view';
import { emission, GlowSprite } from '../fx/glow';
import { Material, type MaterialProps } from '../materials/Material';
import { FONT_SANS, fitText, getNoiseTexture, useCanvasTexture } from '../materials/textures';
import { smoothPath, tube } from '../shapes/geometry';
import type { PartAnnotation, PartMeta, PartProps, Vec3 } from '../types';
import { corrugatedHose, laminations, useWaterTexture } from './_appliance-a';
import {
  addRoundedRect,
  extrudeAlongX,
  extrudeUp,
  HelixCurve,
  mergeAll,
  roundedRectShape,
} from './_em-geometry';
import { Decal } from './_em-kit';
import { arc, extrudeY, polygon, type Pt } from './_motor-geometry';
import { lathe, roundedRectShell, scaleUv, useFollow, useGeometrySet } from './_power-shared';

type Component = 'nenhuma' | 'valvula' | 'pressostato' | 'bomba' | 'motor' | 'trava' | 'placa';

export interface WashingMachineProps {
  /** Water level: 0 (empty) to 1 (high). */
  water?: number;
  /** Inlet valve open: water falls into the basket. */
  filling?: boolean;
  /** Drain pump running: water leaves through the hose. */
  draining?: boolean;
  /** The agitator swings back and forth. */
  agitate?: boolean;
  /** Basket speed in the spin cycle: 0 to 1. */
  spin?: number;
  /** Lid lock engaged. */
  locked?: boolean;
  /** Lid open. */
  lid?: boolean;
  /** Component that lights up. */
  highlight?: Component;
}

const TAU = Math.PI * 2;
const W = 560;
const D = 600;
const TUB_R = 225;
const BASKET_R = 200;
const TUB_Y = 335;
const TUB_TOP = 800;
const WATER_Y = 352;
const WATER_H = 330;
const BELT_Y = 92;
const PULLEY_R = 92;
const MOTOR_X = 188;
const MOTOR_Z = -20;
const MOTOR_PULLEY_R = 21;
const PUMP: Vec3 = [-180, 78, -10];
const HINGE: Vec3 = [0, 917, -146];

const COMPONENTS: { value: Component; label: string }[] = [
  { value: 'nenhuma', label: 'Nenhuma' },
  { value: 'valvula', label: 'Válvula de entrada' },
  { value: 'pressostato', label: 'Pressostato' },
  { value: 'bomba', label: 'Bomba de drenagem' },
  { value: 'motor', label: 'Motor' },
  { value: 'trava', label: 'Trava da tampa' },
  { value: 'placa', label: 'Placa eletrônica' },
];

/** Rounded box with few facets: the machine has dozens of small ones. */
const box = (w: number, h: number, d: number, r: number, bevel?: number) =>
  extrudeUp(roundedRectShape(w, d, r), h, bevel ?? Math.min(r, 0.4), {
    curveSegments: 3,
    bevelSegments: 1,
  });

const unit = (v: unknown) => Math.min(Math.max(Number(v) || 0, 0), 1);

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    water: unit(p.water),
    filling: p.filling === true,
    draining: p.draining === true,
    agitate: p.agitate === true,
    spin: unit(p.spin),
    locked: p.locked === true,
    lid: p.lid === true,
    highlight: (COMPONENTS.find((c) => c.value === p.highlight) ?? COMPONENTS[0]!).value,
  };
};

export const meta: PartMeta = {
  id: 'washing-machine',
  label: 'Máquina de lavar',
  category: 'saidas',
  summary:
    'Máquina de lavar de abertura superior por dentro: tanque, cesto, agitador, válvula de entrada, pressostato, bomba, motor com capacitor, trava da tampa e placa.',
  defaults: {
    water: 0.6,
    filling: false,
    draining: false,
    agitate: false,
    spin: 0,
    locked: false,
    lid: false,
    highlight: 'nenhuma',
  },
  controls: {
    water: { kind: 'number', label: 'Nível da água', min: 0, max: 1, step: 0.05 },
    filling: { kind: 'toggle', label: 'Enchendo' },
    agitate: { kind: 'toggle', label: 'Agitando' },
    draining: { kind: 'toggle', label: 'Drenando' },
    spin: { kind: 'number', label: 'Centrifugação', min: 0, max: 1, step: 0.05 },
    locked: { kind: 'toggle', label: 'Tampa travada' },
    lid: { kind: 'toggle', label: 'Tampa aberta' },
    highlight: { kind: 'select', label: 'Destacar', options: COMPONENTS },
  },
  annotations: (props) => {
    const p = resolve(props);
    const notes: PartAnnotation[] = [
      { at: [0, 0, 0], anchor: 'valvula', text: 'Válvula dupla: solenoides abrem a água' },
      { at: [0, 0, 0], anchor: 'placa', text: 'Placa: comanda cada componente' },
      {
        at: [0, 0, 0],
        anchor: 'pressostato',
        text: 'Pressostato: mede o nível pelo ar da mangueira',
      },
      {
        at: [0, 0, 0],
        anchor: 'trava',
        text: p.locked ? 'Trava: tampa presa' : 'Trava: tampa solta',
      },
      { at: [0, 0, 0], anchor: 'cesto', text: 'Cesto furado, dentro do tanque' },
      { at: [0, 0, 0], anchor: 'camara', text: 'Câmara de ar do pressostato' },
      { at: [0, 0, 0], anchor: 'bomba', text: 'Bomba de drenagem' },
      { at: [0, 0, 0], anchor: 'motor', text: 'Motor com capacitor e correia' },
    ];
    return notes;
  },
  explode: true,
  cutaway: true,
  describe: (props) => {
    const p = resolve(props);
    const doing = [
      p.filling && 'enchendo',
      p.agitate && p.spin <= 0.01 && 'com o agitador em movimento',
      p.draining && 'drenando',
      p.spin > 0.01 && `centrifugando a ${formatNumber(Math.round(p.spin * 100))}% da rotação`,
    ].filter(Boolean);
    const water =
      p.water < 0.01
        ? 'sem água'
        : `com água em ${formatNumber(Math.round(p.water * 100))}% do nível`;
    const lit = COMPONENTS.find((c) => c.value === p.highlight)!;
    const lid = p.lid ? 'aberta' : p.locked ? 'fechada e travada' : 'fechada e destravada';
    return `Máquina de lavar de abertura superior, ${doing.length ? doing.join(', ') : 'parada'}, ${water} e tampa ${lid}${p.highlight === 'nenhuma' ? '' : `. Em destaque: ${lit.label.toLowerCase()}`}.`;
  },
  view: [0.5, 0.42, 1.3],
  stage: { margin: 1.08 },
  animated: (props) => {
    const p = resolve(props);
    return p.filling || p.draining || p.agitate || p.spin > 0.01 || p.highlight !== 'nenhuma';
  },
};

const ring = (steps: number, r: number, cx = 0, cz = 0): Pt[] =>
  arc(r, 0, TAU, steps)
    .slice(0, -1)
    .map(([x, y]) => [x + cx, y - cz] as Pt);

/** V-belt around the two pulleys: outer and inner tangent outlines, extruded. */
function beltGeometry(): BufferGeometry {
  const outline = (grow: number): Pt[] => {
    const r1 = PULLEY_R + grow;
    const r2 = MOTOR_PULLEY_R + grow;
    const dist = Math.hypot(MOTOR_X, MOTOR_Z);
    const axis = Math.atan2(-MOTOR_Z, MOTOR_X);
    const beta = Math.acos((r1 - r2) / dist);
    const big = arc(r1, axis + beta, axis + TAU - beta, 48);
    const small = arc(r2, axis - beta, axis + beta, 20).map(
      ([x, y]) => [x + MOTOR_X, y - MOTOR_Z] as Pt,
    );
    return [...big, ...small];
  };
  const shape = polygon(new Shape(), outline(4));
  shape.holes.push(polygon(new Path(), outline(-3).reverse()));
  return extrudeY(shape, BELT_Y - 5, BELT_Y + 5);
}

/** Grooved pulley with round openings in its web, on Y at height `BELT_Y`. */
function pulley(r: number, bore: number, holes: number): BufferGeometry {
  const rim = lathe(
    [
      [r - 9, BELT_Y - 9],
      [r + 5, BELT_Y - 9],
      [r + 5, BELT_Y - 7],
      [r - 4, BELT_Y - 3],
      [r - 4, BELT_Y + 3],
      [r + 5, BELT_Y + 7],
      [r + 5, BELT_Y + 9],
      [r - 9, BELT_Y + 9],
      [r - 9, BELT_Y - 9],
    ],
    56,
  );
  const web = polygon(new Shape(), ring(48, r - 8));
  for (let i = 0; i < holes; i++) {
    const a = ((i + 0.5) * TAU) / holes;
    web.holes.push(
      polygon(new Path(), ring(20, r * 0.21, r * 0.56 * Math.cos(a), r * 0.56 * Math.sin(a))),
    );
  }
  return mergeAll([
    rim,
    extrudeY(web, BELT_Y - 3, BELT_Y + 3),
    new CylinderGeometry(bore, bore, 24, 24).translate(0, BELT_Y, 0),
  ]);
}

/** Agitator: wide skirt, tapering column with four fins and a cap. */
function agitatorGeometry(): BufferGeometry {
  const body = lathe(
    [
      [0, 372],
      [150, 372],
      [154, 377],
      [150, 384],
      [104, 402],
      [66, 432],
      [48, 480],
      [40, 560],
      [36, 660],
      [36, 700],
      [30, 712],
      [0, 716],
    ],
    56,
  );
  const fin = new Shape();
  fin.moveTo(30, 380);
  fin.lineTo(144, 382);
  fin.bezierCurveTo(128, 430, 92, 440, 82, 500);
  fin.bezierCurveTo(74, 560, 60, 600, 34, 640);
  fin.closePath();
  const fins = Array.from({ length: 4 }, (_, i) =>
    extrudeAlongX(fin, 9, 2.5, { curveSegments: 10 }).rotateY((i * TAU) / 4 + TAU / 8),
  );
  // Slanted ribs that push the clothes down.
  const ribs = [0, 1, 2].map((i) =>
    tube(new HelixCurve(39, 74, 1.1), 4, { radial: 7, segments: 40 })
      .rotateY((i * TAU) / 3)
      .translate(0, 606, 0),
  );
  return mergeAll([body, ...fins, ...ribs]);
}

/** One solenoid coil of the inlet valve, lying along Z towards the front. */
function solenoid(x: number, y: number): BufferGeometry {
  return mergeAll([
    new CylinderGeometry(15, 15, 30, 28).rotateX(Math.PI / 2).translate(x, y, 18),
    box(26, 26, 5, 2, 0.8).translate(x, y - 13, 35),
  ]);
}

export default function WashingMachine(props: WashingMachineProps) {
  const p = resolve(props as PartProps);
  const { cutaway } = useView();
  const reduced = useReducedMotion();
  const noise = getNoiseTexture();
  const streaksV = useWaterTexture('v');
  const streaksU = useWaterTexture('u');

  const basket = useRef<Group>(null);
  const agitator = useRef<Group>(null);
  const bigPulley = useRef<Group>(null);
  const smallPulley = useRef<Group>(null);
  const surface = useRef<Group>(null);
  const section = useRef<Group>(null);
  const stream = useRef<Group>(null);
  const lid = useRef<Group>(null);
  const bolt = useRef<Group>(null);
  const clock = useRef(0);

  useFrame((_, dt) => {
    const step = Math.min(dt, 0.05);
    const pace = reduced ? 0.15 : 1;
    let turn = 0;
    if (p.spin > 0.01) {
      turn = TAU * (0.25 + 1.15 * p.spin) * step * pace;
      if (basket.current) basket.current.rotation.y += turn;
      if (agitator.current) agitator.current.rotation.y += turn;
    } else if (p.agitate && agitator.current) {
      const before = Math.sin(clock.current);
      clock.current += step * 4.2 * pace;
      turn = (Math.sin(clock.current) - before) * 1.5;
      agitator.current.rotation.y += turn;
    }
    if (bigPulley.current) bigPulley.current.rotation.y += turn;
    if (smallPulley.current)
      smallPulley.current.rotation.y += (turn * PULLEY_R) / MOTOR_PULLEY_R / 2;
    if (p.filling) streaksV.offset.y = (streaksV.offset.y + step * 1.9 * pace) % 1;
    if (p.draining) streaksU.offset.x = (streaksU.offset.x - step * 1.4 * pace + 1) % 1;
  });

  useFollow(
    p.water,
    (level) => {
      const h = Math.max(level * WATER_H, 0.01);
      const wet = level > 0.004;
      if (surface.current) {
        surface.current.position.y = WATER_Y + h;
        surface.current.visible = wet;
      }
      if (section.current) {
        section.current.scale.y = h;
        section.current.visible = wet;
      }
      // The jet ends where the water (or the bottom of the basket) begins.
      if (stream.current) stream.current.scale.y = 868 - Math.max(WATER_Y + h, 372);
    },
    4,
  );
  useFollow(p.lid ? 1 : 0, (open) => {
    if (lid.current) lid.current.rotation.x = -1.72 * open;
  });
  useFollow(p.locked ? 1 : 0, (k) => {
    if (bolt.current) bolt.current.position.x = -13 * k;
  });

  const g = useGeometrySet(() => {
    const cover = roundedRectShape(W + 6, D + 6, 28);
    const opening = new Path();
    addRoundedRect(opening, 412, 352, 46, 0, -24, true);
    cover.holes.push(opening);
    const lidFrame = roundedRectShape(440, 366, 40);
    const glass = new Path();
    addRoundedRect(glass, 330, 250, 34, 0, -8, true);
    lidFrame.holes.push(glass);

    // Console: side profile in (−z, y), extruded across the cabinet.
    const consoleShape = (inset: number) =>
      polygon(new Shape(), [
        [176 + inset, 902 + inset * 0.2],
        [298 - inset, 902 + inset * 0.2],
        [298 - inset, 1034 - inset],
        [290 - inset, 1042 - inset],
        [262, 1042 - inset],
        [246 + inset * 0.6, 1034 - inset],
      ]);

    const rods: BufferGeometry[] = [];
    const springs: BufferGeometry[] = [];
    for (const [sx, sz] of [
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ] as const) {
      rods.push(
        tube(
          smoothPath([
            [sx * 238, 872, sz * 250],
            [sx * 222, 610, sz * 226],
            [sx * 205, 352, sz * 200],
          ]),
          3.6,
          { radial: 8, segments: 10 },
        ),
        box(52, 6, 52, 10, 1).translate(sx * 243, 872, sz * 258),
      );
      springs.push(
        tube(new HelixCurve(11, 62, 7), 2, { radial: 5, segments: 70 }).translate(
          sx * 206,
          356,
          sz * 202,
        ),
      );
    }
    const lugs = [1, -1].flatMap((sx) =>
      [1, -1].map((sz) =>
        box(120, 14, 44, 12, 2)
          .rotateY(-sx * sz * (Math.PI / 4))
          .translate(sx * 180, 340, sz * 176),
      ),
    );

    const motorPlate = polygon(new Shape(), [...arc(58, 0, TAU, 40).slice(0, -1)]);
    motorPlate.holes.push(polygon(new Path(), ring(32, 33).reverse()));

    const drainPath: Vec3[] = [
      [PUMP[0] - 4, PUMP[1] + 30, PUMP[2] - 44],
      [PUMP[0] - 10, PUMP[1] + 42, PUMP[2] - 90],
      [-206, 150, -190],
      [-210, 170, -262],
      [-210, 190, -330],
      [-212, 420, -352],
      [-212, 820, -352],
      [-212, 930, -372],
      [-212, 936, -412],
      [-212, 880, -432],
    ];
    const sumpPath: Vec3[] = [
      [-128, 338, -10],
      [-134, 290, -10],
      [-172, 250, -10],
      [-182, 190, -10],
      [-180, 130, -10],
    ];
    const terminals = (xs: [number, number, number][]) =>
      xs.map(([x, y, z]) => new BoxGeometry(6.3, 0.9, 11).translate(x, y, z));

    return {
      cabinet: roundedRectShell(W, D, 24, 34, 896, 4, 6),
      plinth: roundedRectShell(W - 10, D - 10, 20, 26, 70, 6, 6),
      feet: mergeAll(
        [1, -1].flatMap((sx) =>
          [1, -1].map((sz) =>
            lathe(
              [
                [0, 0],
                [20, 0],
                [22, 3],
                [18, 12],
                [8, 15],
                [8, 34],
                [0, 34],
              ],
              24,
            ).translate(sx * 236, 0, sz * 256),
          ),
        ),
      ),
      cover: extrudeUp(cover, 20, 6, { curveSegments: 10 }).translate(0, 894, 0),
      funnel: roundedRectShell(420, 360, 50, 806, 904, 4, 8).translate(0, 0, 24),
      lidFrame: extrudeUp(lidFrame, 15, 5, { curveSegments: 10 }).translate(0, 0, 183),
      lidGlass: box(338, 5, 258, 36, 1).translate(0, 5, 175),
      lidHook: mergeAll([
        box(8, 34, 20, 2, 1).translate(196, -32, 116),
        new CylinderGeometry(7, 7, 380, 16).rotateZ(Math.PI / 2).translate(0, 4, 0),
      ]),
      console: extrudeAlongX(consoleShape(0), W + 6, 8),
      consoleInner: extrudeAlongX(consoleShape(6), W - 14, 2),
      knob: lathe(
        [
          [0, 0],
          [30, 0],
          [32, 2],
          [32, 5],
          [25, 7],
          [23, 22],
          [21, 24],
          [0, 24.6],
        ],
        56,
      ).rotateX(Math.PI / 2),
      button: mergeAll(
        [0, 1, 2].map((i) =>
          box(34, 6, 18, 6, 2)
            .rotateX(Math.PI / 2)
            .translate(i * 46, 0, 0),
        ),
      ),

      tub: lathe(
        [
          [0, TUB_Y],
          [TUB_R - 22, TUB_Y],
          [TUB_R - 6, TUB_Y + 5],
          [TUB_R, TUB_Y + 20],
          [TUB_R, TUB_TOP - 10],
          [TUB_R + 7, TUB_TOP - 8],
          [TUB_R + 7, TUB_TOP],
          [TUB_R - 26, TUB_TOP + 5],
          [TUB_R - 42, TUB_TOP + 5],
          [TUB_R - 42, TUB_TOP],
          [TUB_R - 6, TUB_TOP - 5],
          [TUB_R - 6, TUB_Y + 22],
          [TUB_R - 26, TUB_Y + 7],
          [0, TUB_Y + 7],
        ],
        80,
      ),
      lugs: mergeAll([
        ...lugs,
        // Ribs under the tub.
        ...Array.from({ length: 8 }, (_, i) =>
          new BoxGeometry(150, 16, 5).translate(120, TUB_Y - 6, 0).rotateY((i * TAU) / 8 + 0.2),
        ),
      ]),
      rods: mergeAll(rods),
      springs: mergeAll(springs),
      basketWall: scaleUv(
        lathe(
          [
            [BASKET_R, 372],
            [BASKET_R, 752],
            [BASKET_R - 2, 752],
            [BASKET_R - 2, 372],
            [BASKET_R, 372],
          ],
          80,
        ),
        44,
        14,
      ),
      basketSolid: mergeAll([
        lathe(
          [
            [0, 358],
            [BASKET_R - 14, 358],
            [BASKET_R - 2, 364],
            [BASKET_R + 1.5, 374],
            [BASKET_R - 3, 374],
            [BASKET_R - 14, 366],
            [0, 366],
          ],
          80,
        ),
        // Pressed bands of the drum.
        ...[470, 610].map((y) =>
          new TorusGeometry(BASKET_R, 2.4, 6, 80).rotateX(Math.PI / 2).translate(0, y, 0),
        ),
      ]),
      balance: lathe(
        [
          [BASKET_R - 20, 748],
          [BASKET_R + 3, 748],
          [BASKET_R + 5, 752],
          [BASKET_R + 5, 782],
          [BASKET_R, 788],
          [BASKET_R - 20, 788],
          [BASKET_R - 26, 780],
          [BASKET_R - 26, 756],
          [BASKET_R - 20, 748],
        ],
        80,
      ),
      agitator: agitatorGeometry(),
      agitatorCap: lathe(
        [
          [0, 712],
          [33, 712],
          [34, 716],
          [28, 728],
          [0, 732],
        ],
        40,
      ),

      // Gearcase, brake drum and hollow shaft between pulley and basket.
      gearcase: lathe(
        [
          [0, 108],
          [30, 108],
          [32, 112],
          [32, 140],
          [58, 146],
          [61, 152],
          [61, 214],
          [56, 220],
          [34, 226],
          [34, 262],
          [70, 268],
          [72, 280],
          [40, 292],
          [30, 322],
          [30, 350],
          [0, 350],
        ],
        56,
      ),
      shaft: new CylinderGeometry(9, 9, 330, 24).translate(0, 235, 0),
      frame: mergeAll([
        box(470, 7, 70, 12, 1.5).translate(8, 300, -20),
        box(80, 7, 330, 12, 1.5).translate(0, 293, -10),
        ...[-34, 34].map((z) =>
          new CylinderGeometry(6, 6, 52, 14).translate(MOTOR_X + 46, 276, MOTOR_Z + z * 0.6),
        ),
        ...[-34, 34].map((z) =>
          new CylinderGeometry(6, 6, 52, 14).translate(MOTOR_X - 46, 276, MOTOR_Z + z * 0.6),
        ),
      ]),
      bigPulley: pulley(PULLEY_R, 15, 6),
      smallPulley: pulley(MOTOR_PULLEY_R, 10, 0),
      belt: beltGeometry(),

      // Motor, on its own axis.
      motorStack: laminations(
        polygon(new Shape(), [
          ...[0, 1, 2, 3].flatMap((k) => arc(60, (k * TAU) / 4 - 0.58, (k * TAU) / 4 + 0.58, 8)),
        ]),
        168,
        16,
        3,
        0.8,
      ),
      motorWinding: mergeAll(
        [163, 221].map((y) =>
          new TorusGeometry(41, 10, 12, 40)
            .rotateX(Math.PI / 2)
            .scale(1, 0.95, 1)
            .translate(0, y, 0),
        ),
      ),
      motorBells: mergeAll([
        lathe(
          [
            [9, 122],
            [16, 122],
            [18, 134],
            [36, 140],
            [40, 146],
            [10, 146],
          ],
          40,
        ),
        lathe(
          [
            [10, 238],
            [40, 238],
            [36, 246],
            [18, 250],
            [14, 256],
            [0, 256],
          ],
          40,
        ),
        // Arms that hold the end bells to the stack.
        ...[140, 239].flatMap((y) =>
          [0, 1, 2, 3].map((k) =>
            box(26, 5, 13, 3, 1)
              .translate(44, y, 0)
              .rotateY((k * TAU) / 4 + TAU / 8),
          ),
        ),
        ...[0, 1, 2, 3].map((k) =>
          new CylinderGeometry(3.2, 3.2, 106, 10)
            .translate(52, 192, 0)
            .rotateY((k * TAU) / 4 + TAU / 8),
        ),
      ]),
      motorShaft: new CylinderGeometry(7, 7, 176, 20).translate(0, 168, 0),
      capacitor: lathe(
        [
          [0, 0],
          [17, 0],
          [19, 2],
          [19, 74],
          [17, 76],
          [0, 76],
        ],
        40,
      ),
      capTabs: mergeAll([-6, 6].map((x) => new BoxGeometry(6.3, 10, 0.9).translate(x, -5, 0))),

      // Pump, around its own origin: volute, filter cap and synchronous motor.
      pumpVolute: mergeAll([
        lathe(
          [
            [0, 0],
            [40, 0],
            [44, 4],
            [44, 30],
            [40, 34],
            [17, 38],
            [17, 62],
            [13, 62],
            [13, 36],
            [0, 36],
          ],
          48,
        ),
        new CylinderGeometry(15, 15, 40, 24).rotateX(Math.PI / 2).translate(-4, 18, -40),
        ...[0, 1, 2].map((i) =>
          new CylinderGeometry(6, 6, 34, 14).translate(47, 17, 0).rotateY((i * TAU) / 3 + 0.5),
        ),
      ]),
      pumpCore: laminations(roundedRectShape(58, 44, 4), -44, 12, 3, 0.8),
      pumpCoils: mergeAll([-1, 1].map((s) => box(21, 44, 60, 7, 2).translate(s * 17, -47, 0))),

      // Pressure switch on its own origin, disc facing the front.
      switchBody: mergeAll([
        lathe(
          [
            [0, 0],
            [34, 0],
            [36, 2],
            [36, 8],
            [33, 9],
            [33, 17],
            [28, 21],
            [0, 21],
          ],
          48,
        ).rotateX(Math.PI / 2),
        new CylinderGeometry(4.6, 5.4, 22, 16).translate(0, -42, 9),
        box(40, 14, 14, 2, 1).translate(0, 33, 3),
      ]),
      airHose: tube(
        smoothPath(
          [
            [-150, 912, -228],
            [-152, 886, -226],
            [-190, 862, -190],
            [-244, 820, -90],
            [-256, 740, -20],
            [-256, 600, -6],
            [-255, 480, -6],
            [-249, 432, -6],
          ],
          0.5,
        ),
        4.2,
        { radial: 10, segments: 110 },
      ),
      chamber: mergeAll([
        lathe(
          [
            [0, 352],
            [12, 352],
            [14, 354],
            [14, 412],
            [8, 422],
            [5, 424],
            [5, 440],
            [0, 440],
          ],
          28,
        ).translate(-(TUB_R + 15), 0, -6),
        box(30, 16, 18, 4, 1).translate(-(TUB_R + 4), 356, -6),
      ]),

      // Double inlet valve on its own origin: threads to the back, coils to the front.
      valveBody: mergeAll([
        box(88, 30, 24, 6, 2).translate(0, -15, -8),
        ...[-24, 24].flatMap((x) => [
          new CylinderGeometry(9.5, 9.5, 36, 28).rotateX(Math.PI / 2).translate(x, 0, -36),
          // 3/4" thread.
          ...[0, 1, 2, 3, 4].map((i) =>
            new TorusGeometry(12.2, 1.1, 6, 28).translate(x, 0, -53 + i * 3.4),
          ),
          new CylinderGeometry(12.2, 12.2, 18, 28).rotateX(Math.PI / 2).translate(x, 0, -46),
        ]),
        new CylinderGeometry(8, 8, 26, 20).translate(0, -26, -6),
      ]),
      valveCoils: mergeAll([solenoid(-24, 0), solenoid(24, 0)]),
      valveHose: tube(
        smoothPath(
          [
            [185, 912, -238],
            [184, 890, -234],
            [150, 878, -200],
            [96, 876, -168],
            [70, 872, -148],
          ],
          0.5,
        ),
        10,
        { radial: 14, segments: 40 },
      ),
      spout: box(64, 12, 26, 6, 2).translate(66, 866, -140),
      stream: new CylinderGeometry(17, 11, 1, 20, 1, true).translate(0, -0.5, 0),

      lockBody: mergeAll([
        box(44, 30, 70, 4, 1.5).translate(232, 860, -30),
        box(16, 14, 24, 3, 1).translate(246, 847, -30),
      ]),
      lockBolt: box(26, 8, 14, 2, 1).translate(210, 871, -30),

      // Board, on its own origin, facing the front.
      boardTray: box(196, 12, 84, 6, 2)
        .rotateX(Math.PI / 2)
        .translate(0, 0, -13),
      boardPlate: box(184, 1.6, 74, 2, 0.2).rotateX(Math.PI / 2),
      boardDark: mergeAll([
        ...[-74, -50, -26].map((x) => box(18, 15, 14, 1.5, 0.5).translate(x, 0, -18)),
        box(26, 3, 8, 0.8, 0.3).translate(18, 0, 6),
        ...[-6, 10, 26, 42].map((x) => box(9, 4, 10, 1, 0.3).translate(x, 0, -14)),
        new CylinderGeometry(8, 8, 20, 24).translate(68, 10, 16),
        new CylinderGeometry(5, 5, 13, 20).translate(50, 6.5, 20),
      ]).rotateX(Math.PI / 2),
      boardLight: mergeAll([
        ...[-68, -36, -4, 28].map((x) => box(26, 11, 9, 1, 0.4).translate(x, 0, 29)),
        box(28, 20, 24, 2, 0.6).translate(68, 0, -18),
      ]).rotateX(Math.PI / 2),

      sump: corrugatedHose(sumpPath, 17, 11, 14),
      drain: corrugatedHose(drainPath, 15, 9, 12),
      drainWater: mergeAll([
        scaleUv(tube(smoothPath(sumpPath, 0.5), 18, { radial: 12, segments: 30 }), 3, 1),
        scaleUv(tube(smoothPath(drainPath, 0.5), 16, { radial: 12, segments: 110 }), 18, 1),
        scaleUv(new CylinderGeometry(12, 8, 860, 16, 1, true).translate(-212, 448, -434), 1, 1),
      ]),
      harness: mergeAll([
        ...[0, 1, 2].map((i) =>
          tube(
            smoothPath(
              [
                [40 + i * 6, 908, -236],
                [120 + i * 5, 880, -262],
                [246, 780, -272 + i * 5],
                [250 + i * 4, 520, -250],
                [236 + i * 4, 320, -130],
                [214, 262 + i * 4, -52],
              ],
              0.5,
            ),
            2,
            { radial: 6, segments: 50 },
          ),
        ),
        ...terminals([
          [228, 872, 8],
          [238, 872, 8],
        ]),
      ]),
      cord: tube(
        smoothPath(
          [
            [120, 60, -296],
            [120, 44, -330],
            [150, 6, -370],
            [260, 5, -400],
          ],
          0.5,
        ),
        5,
        { radial: 10, segments: 50 },
      ),
    };
  }, []);

  const holes = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#000000';
      for (const [x, y] of [
        [0.25, 0.25],
        [0.75, 0.75],
      ] as const) {
        ctx.beginPath();
        ctx.arc(x * w, y * h, w * 0.13, 0, TAU);
        ctx.fill();
      }
    },
    'lavadora-furos',
    { width: 128, height: 128, color: false, repeat: true },
  );
  const face = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#39434b';
      const text = (t: string, x: number, y: number, size: number, width: number) =>
        fitText(ctx, t, x * w, y * h, width * w, size * h, { weight: 600, family: FONT_SANS });
      // Programs around the knob.
      const names = ['PESADO', 'NORMAL', 'RÁPIDO', 'ENXAGUAR', 'CENTRIFUGAR', 'DELICADO'];
      names.forEach((n, i) => {
        const a = ((i * 60 - 60) * Math.PI) / 180;
        const x = 0.79 + Math.cos(a) * 0.115;
        text(n, x, 0.5 + Math.sin(a) * 0.38, 0.1, 0.1);
      });
      ['NÍVEL', 'ÁGUA', 'INICIAR'].forEach((n, i) => text(n, 0.1 + i * 0.088, 0.78, 0.1, 0.08));
      ['ENCHER', 'LAVAR', 'ENXAGUAR', 'CENTRIFUGAR', 'TAMPA'].forEach((n, i) =>
        text(n, 0.4 + i * 0.056, 0.72, 0.075, 0.052),
      );
    },
    'lavadora-painel',
    { width: 2048, height: 384, fonts: [`600 40px ${FONT_SANS}`] },
  );
  const tracks = useCanvasTexture(
    (ctx, w, h) => {
      ctx.strokeStyle = '#2f8a57';
      ctx.lineWidth = h * 0.018;
      for (let i = 0; i < 16; i++) {
        const x = w * (0.05 + i * 0.045);
        ctx.beginPath();
        ctx.moveTo(x, h * 0.9);
        ctx.lineTo(x, h * (0.55 + (i % 4) * 0.05));
        ctx.lineTo(x + w * 0.05 * ((i % 3) - 1), h * (0.45 - (i % 5) * 0.03));
        ctx.stroke();
      }
      ctx.fillStyle = '#eef2ea';
      ['VÁLVULA', 'BOMBA', 'MOTOR', 'TRAVA'].forEach((t, i) =>
        fitText(ctx, t, w * (0.13 + i * 0.174), h * 0.77, w * 0.14, h * 0.07, {
          weight: 700,
          family: FONT_SANS,
        }),
      );
      ctx.strokeStyle = '#eef2ea';
      ctx.lineWidth = 2;
      for (const x of [0.04, 0.17, 0.3]) ctx.strokeRect(w * x, h * 0.14, w * 0.12, h * 0.25);
    },
    'lavadora-placa',
    { width: 1024, height: 420, fonts: [`700 40px ${FONT_SANS}`] },
  );

  const lit = (id: Component): MaterialProps =>
    p.highlight === id ? { emissive: '#ff9d1e', emissiveIntensity: 0.9 } : {};
  const halo = (id: Component, position: Vec3, size: number): ReactNode =>
    p.highlight === id && (
      <GlowSprite color="#ffb347" intensity={0.55} size={size} position={position} always />
    );
  const paint: MaterialProps = { color: '#eef0f0', roughness: 0.28, clearcoat: 0.5 };
  // The console cover turns to glass in the cutaway, to show what it holds.
  const shell = cutaway ? 'vidro' : 'chapa';
  const ghost: MaterialProps = cutaway
    ? { transparent: true, opacity: 0.16, depthWrite: false }
    : {};
  const water: MaterialProps = {
    color: '#4fa8dc',
    roughness: 0.06,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  };

  return (
    <group>
      {/* Cabinet. */}
      <Explode offset={[-690, 0, 0]}>
        <mesh geometry={g.cabinet}>
          <Material {...paint} clip cutColor="#a9b1b5" />
        </mesh>
        <mesh geometry={g.plinth}>
          <Material preset="absDark" color="#4a5157" clip cutColor="#6d757c" />
        </mesh>
        <mesh geometry={g.feet}>
          <Material preset="rubber" color="#2b2e32" clip />
        </mesh>
      </Explode>
      <mesh geometry={g.cord}>
        <Material preset="rubber" color="#3a3d42" />
      </mesh>

      {/* Top cover and lid. */}
      <Explode offset={[-690, 170, 0]}>
        <mesh geometry={g.cover}>
          <Material {...paint} clip cutColor="#a9b1b5" />
        </mesh>
        <mesh geometry={g.funnel}>
          <Material preset="absWhite" color="#dfe4e6" clip cutColor="#a9b1b5" />
        </mesh>
        <group ref={lid} position={HINGE}>
          <mesh geometry={g.lidFrame}>
            <Material {...paint} color="#dfe5e8" clip cutColor="#a9b1b5" />
          </mesh>
          <mesh geometry={g.lidGlass}>
            <Material
              color="#24313b"
              roughness={0.05}
              clearcoat={1}
              transparent
              opacity={0.62}
              clip
              cutColor="#40525f"
            />
          </mesh>
          <mesh geometry={g.lidHook}>
            <Material preset="absGray" />
          </mesh>
        </group>
      </Explode>

      {/* Lid lock beside the opening. */}
      <Explode offset={[30, 70, 60]}>
        <mesh geometry={g.lockBody}>
          <Material preset="pbtBlack" color="#33373d" {...lit('trava')} />
        </mesh>
        <group ref={bolt}>
          <mesh geometry={g.lockBolt}>
            <Material preset="nickel" color={p.locked ? '#e8a23a' : '#d5d8db'} {...lit('trava')} />
          </mesh>
        </group>
        {halo('trava', [230, 875, 10], 190)}
        <Anchor name="trava" position={[232, 878, 6]} />
      </Explode>

      {/* Console. */}
      <Explode offset={[0, 330, 0]}>
        <mesh geometry={g.console} userData={cutaway ? { noShadow: true } : {}}>
          <Material key={shell} {...paint} {...ghost} />
        </mesh>
        <group position={[0, 968, -211.5]} rotation={[-0.487, 0, 0]}>
          <Decal
            map={face}
            width={540}
            height={101}
            position={[0, 0, 0.6]}
            opacity={cutaway ? 0.25 : 1}
          />
          <group position={[156, 0, 0]}>
            <mesh geometry={g.knob}>
              <Material key={shell} preset="absGray" color="#c4ccd1" roughness={0.3} {...ghost} />
            </mesh>
            <mesh position={[0, 14, 24.6]}>
              <boxGeometry args={[3, 14, 1]} />
              <Material key={shell} color="#2f6f9c" roughness={0.4} {...ghost} />
            </mesh>
          </group>
          <mesh geometry={g.button} position={[-216, 4, -2]}>
            <Material key={shell} preset="absGray" color="#aeb9bf" roughness={0.35} {...ghost} />
          </mesh>
          {[p.filling, p.agitate && p.spin <= 0.01, p.draining, p.spin > 0.01, p.locked].map(
            (on, i) => (
              <mesh key={i} position={[-54 + i * 30.2, 4, 1]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[3.4, 3.4, 2.4, 18]} />
                <Material
                  color={on ? '#ffd9a0' : '#7f8a90'}
                  roughness={0.3}
                  {...emission(i === 4 ? '#ff4a2a' : '#38d66b', on ? 0.6 : 0, 8)}
                />
              </mesh>
            ),
          )}
        </group>
      </Explode>

      {/* What the console holds. */}
      <Explode offset={[0, 130, 40]}>
        <group position={[185, 938, -250]}>
          <mesh geometry={g.valveBody}>
            <Material preset="nylonNatural" color="#f1efe8" {...lit('valvula')} />
          </mesh>
          <mesh geometry={g.valveCoils}>
            <Material preset="pbtBlue" color="#2f6fb8" {...lit('valvula')} />
          </mesh>
          {halo('valvula', [0, 0, 44], 230)}
          <Anchor name="valvula" position={[20, 6, 38]} />
        </group>
        <group position={[5, 962, -240]} rotation={[-0.487, 0, 0]}>
          <mesh geometry={g.boardTray}>
            <Material preset="absGray" color="#aab2b6" {...lit('placa')} />
          </mesh>
          <mesh geometry={g.boardPlate}>
            <Material preset="solderMask" {...lit('placa')} />
          </mesh>
          <Decal map={tracks} width={182} height={74} position={[0, 0, 1.8]} />
          <mesh geometry={g.boardDark} position={[0, 0, 1.6]}>
            <Material preset="epoxyBlack" />
          </mesh>
          <mesh geometry={g.boardLight} position={[0, 0, 1.6]}>
            <Material preset="absWhite" />
          </mesh>
          {halo('placa', [0, 0, 24], 330)}
          <Anchor name="placa" position={[0, 14, 16]} />
        </group>
        <group position={[-150, 956, -238]}>
          <mesh geometry={g.switchBody}>
            <Material preset="absWhite" color="#d8dde0" {...lit('pressostato')} />
          </mesh>
          <mesh position={[0, 0, 21.5]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[9, 9, 5, 28]} />
            <Material preset="brass" />
          </mesh>
          {halo('pressostato', [0, 0, 30], 210)}
          <Anchor name="pressostato" position={[6, 10, 24]} />
        </group>
      </Explode>
      <Explode offset={[0, 50, 0]}>
        <mesh geometry={g.valveHose}>
          <Material preset="rubber" color="#5b636a" />
        </mesh>
        <mesh geometry={g.spout}>
          <Material preset="absWhite" color="#cfd6da" />
        </mesh>
      </Explode>

      {/* Tub, water, air chamber and suspension. */}
      <Explode offset={[0, 40, 0]}>
        <mesh geometry={g.tub}>
          <Material color="#dbe5ea" roughness={0.5} clip cutColor="#8fa9b6" />
        </mesh>
        <mesh geometry={g.lugs}>
          <Material color="#cfdae0" roughness={0.5} clip cutColor="#8fa9b6" />
        </mesh>
        <mesh geometry={g.rods}>
          <Material preset="zinc" clip />
        </mesh>
        <mesh geometry={g.springs}>
          <Material preset="steel" clip />
        </mesh>
        <mesh geometry={g.airHose}>
          <Material preset="pvc" color="#e0752d" {...lit('pressostato')} />
        </mesh>
        <mesh geometry={g.chamber}>
          <Material preset="absWhite" color="#e98b4a" roughness={0.4} {...lit('pressostato')} />
        </mesh>
        <Anchor name="camara" position={[-(TUB_R + 16), 392, 8]} />
        <group ref={surface} userData={{ noShadow: true }}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={3} userData={{ noShadow: true }}>
            <circleGeometry args={[TUB_R - 6.5, 72]} />
            <Material {...water} clip thin />
          </mesh>
        </group>
        {/* Cut face of the water. */}
        <group ref={section} position={[0, WATER_Y, -1]} userData={{ noShadow: true }}>
          {cutaway && (
            <mesh position={[0, 0.5, 0]} renderOrder={4} userData={{ noShadow: true }}>
              <planeGeometry args={[(TUB_R - 6.5) * 2, 1]} />
              <Material {...water} opacity={0.5} side={DoubleSide} />
            </mesh>
          )}
        </group>
        {p.filling && (
          <group ref={stream} position={[66, 868, -136]}>
            <mesh geometry={g.stream} renderOrder={5}>
              <Material
                map={streaksV}
                color="#d8f0ff"
                roughness={0.08}
                transparent
                opacity={0.85}
                side={DoubleSide}
              />
            </mesh>
          </group>
        )}
      </Explode>

      {/* Basket and agitator. */}
      <Explode offset={[560, -300, 0]}>
        <group ref={basket}>
          <mesh geometry={g.basketWall}>
            <Material
              preset="steel"
              color="#dde1e4"
              metalness={0.75}
              roughness={0.34}
              alphaMap={holes}
              alphaTest={0.5}
              clip
              cutColor="#7f868c"
            />
          </mesh>
          <mesh geometry={g.basketSolid}>
            <Material
              preset="steel"
              color="#dde1e4"
              metalness={0.75}
              roughness={0.34}
              clip
              cutColor="#7f868c"
            />
          </mesh>
          <mesh geometry={g.balance}>
            <Material preset="absWhite" color="#b9c6cd" clip cutColor="#7d929d" />
          </mesh>
        </group>
        <Anchor name="cesto" position={[-150, 640, -130]} />
      </Explode>
      <Explode offset={[560, 170, 0]}>
        <group ref={agitator}>
          <mesh geometry={g.agitator}>
            <Material color="#3f86b5" roughness={0.36} clearcoat={0.3} />
          </mesh>
          <mesh geometry={g.agitatorCap}>
            <Material preset="absWhite" />
          </mesh>
        </group>
      </Explode>

      {/* Transmission. */}
      <mesh geometry={g.gearcase}>
        <Material preset="aluminum" color="#b9bdc1" roughness={0.48} roughnessMap={noise} />
      </mesh>
      <mesh geometry={g.shaft}>
        <Material preset="steel" roughness={0.2} />
      </mesh>
      <mesh geometry={g.frame}>
        <Material color="#a4adb3" metalness={0.45} roughness={0.55} />
      </mesh>
      <Explode offset={[0, -40, 0]}>
        <group ref={bigPulley}>
          <mesh geometry={g.bigPulley}>
            <Material preset="aluminum" roughness={0.4} />
          </mesh>
        </group>
        <mesh geometry={g.belt}>
          <Material preset="rubber" color="#26282b" />
        </mesh>
      </Explode>

      {/* Motor and capacitor. */}
      <Explode offset={[70, 0, 190]}>
        <group position={[MOTOR_X, 0, MOTOR_Z]}>
          <mesh geometry={g.motorStack}>
            <Material
              preset="siliconSteel"
              color="#8c9096"
              roughnessMap={noise}
              {...lit('motor')}
            />
          </mesh>
          <mesh geometry={g.motorWinding}>
            <Material preset="magnetWire" {...lit('motor')} />
          </mesh>
          <mesh geometry={g.motorBells}>
            <Material preset="aluminum" {...lit('motor')} />
          </mesh>
          <mesh geometry={g.motorShaft}>
            <Material preset="steel" roughness={0.2} />
          </mesh>
          <group ref={smallPulley}>
            <mesh geometry={g.smallPulley}>
              <Material preset="steel" />
            </mesh>
          </group>
          {halo('motor', [0, 195, 64], 330)}
          <Anchor name="motor" position={[16, 200, 58]} />
        </group>
        <group position={[97, 206, -6]}>
          <mesh geometry={g.capacitor}>
            <Material preset="absWhite" color="#e9e6da" {...lit('motor')} />
          </mesh>
          <mesh geometry={g.capTabs}>
            <Material preset="tin" />
          </mesh>
        </group>
      </Explode>

      {/* Drain pump and its hoses. */}
      <Explode offset={[-20, 0, 190]}>
        <group position={PUMP}>
          <mesh geometry={g.pumpVolute}>
            <Material preset="absWhite" color="#d5dde1" {...lit('bomba')} />
          </mesh>
          <mesh geometry={g.pumpCore}>
            <Material preset="siliconSteel" color="#8c9096" {...lit('bomba')} />
          </mesh>
          <mesh geometry={g.pumpCoils}>
            <Material preset="pbtBlack" color="#8c2f28" {...lit('bomba')} />
          </mesh>
          {halo('bomba', [0, 10, 60], 260)}
          <Anchor name="bomba" position={[10, 18, 44]} />
        </group>
      </Explode>
      {[g.sump, g.drain].map((hose, i) => (
        <mesh key={i} geometry={hose}>
          <Material color="#8d99a1" roughness={0.45} />
        </mesh>
      ))}
      {p.draining && (
        <mesh geometry={g.drainWater}>
          <Material
            map={streaksU}
            color="#d8f0ff"
            roughness={0.1}
            emissive="#1c6fa8"
            emissiveIntensity={0.35}
          />
        </mesh>
      )}
      <mesh geometry={g.harness}>
        <Material preset="pvc" color="#c9b23a" />
      </mesh>
    </group>
  );
}
