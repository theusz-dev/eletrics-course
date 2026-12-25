/**
 * Single-channel reflective infrared line sensor module, the kind sold for
 * line followers and obstacle detection: 32 × 14 mm blue board, FR-4
 * 1,6 mm. At one end the reflective optical sensor (black housing about
 * 10,2 × 5,8 × 7 mm with two windows: the infrared LED, clear with a blue
 * tint, and the phototransistor, black, which only passes infrared), on
 * four leads. In the middle the dual comparator (SOIC-8), the blue
 * multi-turn trimmer that sets the threshold and the 3,1 mm mounting hole;
 * at the other end the 4-pin 2,54 mm header (VCC, GND, DO, AO) and two chip
 * LEDs: power and signal. Typical values: 220 Ω for the infrared LED,
 * 10 kΩ pull-up on the phototransistor, 10 kΩ trimmer.
 *
 * The parts are baked into a few merged meshes (`_gate-batch.tsx`). The
 * module works with the sensor facing the floor, 2 to 5 mm above it; the
 * model shows it lying on its back, sensor up.
 */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { CylinderGeometry, Quaternion, Vector3, type Mesh } from 'three';
import { GlowSprite } from '../fx/glow';
import { Anchor, useView } from '../core/view';
import { Material } from '../materials/Material';
import { boardPoint, type PcbLayout, type PcbPad, type PcbSilk, type Point } from '../pcb/layout';
import { PrintedCircuitBoard } from '../pcb/PrintedCircuitBoard';
import { axialLathe } from '../shapes/geometry';
import { useDisposable } from '../shapes/Wire';
import type { PartAnnotation, PartMeta, PartProps, Vec3 } from '../types';
import { BakeBlock, BakeLayer, BakePart, BatchRoot } from './_gate-batch';
import { mergeAll } from './_em-geometry';
import { box, ChipParts, SmdLed, SMD_LED_TOP, type ChipItem } from './_mcu-parts';
import IcQfp from './ic-qfp';
import PinHeader from './pin-header';
import Trimpot from './trimpot';

export interface LineSensorModuleProps {
  /** Light reflected back (white floor): the comparator switches and the signal LED lights. */
  reflecting?: boolean;
  /** Threshold trimmer, 0 to 1. */
  threshold?: number;
  /** Shows the infrared beam leaving the LED and bouncing back. */
  beam?: boolean;
}

const W = 32;
const H = 14;
const T = 1.6;
const BOARD = { width: W, height: H, thickness: T };
/** Board bottom above the bench: the module rests on its solder joints. */
const BASE = 1.9;

const HEADER: Point = [2.2, 7];
const HEADER_PINS = [
  { label: 'VCC', y: 3.19 },
  { label: 'GND', y: 5.73 },
  { label: 'DO', y: 8.27 },
  { label: 'AO', y: 10.81 },
];
const TRIM: Point = [10.2, 3.6];
const HOLE: Point = [10.2, 10.6];
const U1: Point = [18.4, 7];
const LED_PWR: Point = [15.0, 12.9];
const LED_SIG: Point = [20.6, 12.9];
/** Reflective sensor: centre of the housing and its two windows. */
const SENSOR: Point = [27.6, 7];
const BODY = { x: 5.8, y: 10.2, h: 7 };
const WIN_LED: Point = [SENSOR[0], SENSOR[1] - 2.55];
const WIN_PT: Point = [SENSOR[0], SENSOR[1] + 2.55];
const SENSOR_LEADS: Point[] = [-1, 1].flatMap((sx) =>
  [-1, 1].map((sy): Point => [SENSOR[0] + sx * 1.27, SENSOR[1] + sy * 2.54]),
);

const CHIPS: { at: Point; deg?: number; kind: ChipItem['kind'] }[] = [
  { at: [22.7, 3.2], deg: 90, kind: 'r' },
  { at: [22.7, 10.8], deg: 90, kind: 'r' },
  { at: [14.6, 7.0], deg: 90, kind: 'r' },
  { at: [16.8, 1.4], kind: 'r' },
  { at: [20.6, 1.4], kind: 'r' },
  { at: [16.2, 10.9], kind: 'c' },
];

const text = (
  at: Point,
  value: string,
  size = 1,
  extra: Partial<Extract<PcbSilk, { kind: 'text' }>> = {},
): PcbSilk => ({ kind: 'text', at, text: value, size, ...extra });

const smdPair = (at: Point, deg: number, half: number, w: number, h: number): PcbPad[] =>
  [-1, 1].map((s) => {
    const a = (deg * Math.PI) / 180;
    return {
      at: [at[0] + s * half * Math.cos(a), at[1] + s * half * Math.sin(a)] as Point,
      size: [w, h] as Point,
      rotation: deg,
      shape: 'rect' as const,
    };
  });

function buildLayout(): PcbLayout {
  const pads: PcbPad[] = [];
  for (const p of HEADER_PINS)
    pads.push({
      at: [HEADER[0], p.y],
      drill: 1.0,
      size: 1.7,
      solder: true,
      ...(p.label === 'GND' ? { net: 'GND' } : {}),
      ...(p.label === 'VCC' ? { shape: 'square' as const } : {}),
    });
  for (const dx of [-2.54, 0, 2.54])
    pads.push({ at: [TRIM[0] + dx, TRIM[1]], drill: 0.8, size: 1.5, solder: true });
  for (const at of SENSOR_LEADS) pads.push({ at, drill: 0.8, size: 1.5, solder: true });
  // SOIC-8 turned 90°: pins along y, rows at x ± 2,7.
  for (const sx of [-1, 1])
    for (let i = 0; i < 4; i++)
      pads.push({
        at: [U1[0] + sx * 2.7, U1[1] + (i - 1.5) * 1.27],
        size: [1.55, 0.6],
        shape: 'rect',
      });
  for (const c of CHIPS) pads.push(...smdPair(c.at, c.deg ?? 0, 0.95, 0.95, 1.4));
  for (const l of [LED_PWR, LED_SIG]) pads.push(...smdPair(l, 0, 0.9, 0.9, 1.3));

  const silk: PcbSilk[] = [
    ...HEADER_PINS.map((p) => text([4.0, p.y], p.label, 0.6, { rotation: 90 })),
    text([LED_PWR[0] + 1.5, LED_PWR[1]], 'PWR', 0.55, { align: 'left' }),
    text([LED_SIG[0] + 1.5, LED_SIG[1]], 'D0', 0.55, { align: 'left' }),
    { kind: 'rect', at: SENSOR, size: [BODY.x + 0.5, BODY.y + 0.5], width: 0.15 },
    { kind: 'rect', at: U1, size: [4.2, 5.4], width: 0.12 },
    text([U1[0], U1[1] + 3.6], 'U1', 0.6),
    { kind: 'circle', at: HOLE, r: 2.5, width: 0.15 },
  ];

  return {
    width: W,
    height: H,
    thickness: T,
    corner: 0.8,
    copper: 'both',
    mask: 'azul',
    finish: 'hasl',
    pads,
    holes: [{ at: HOLE, drill: 3.1 }],
    traces: [
      {
        points: [
          [HEADER[0], HEADER_PINS[0]!.y],
          [6.2, 3.19],
          [6.2, 5.2],
          [TRIM[0] - 2.54, 5.2],
          [TRIM[0] - 2.54, TRIM[1]],
        ],
        width: 0.5,
      },
      {
        points: [
          [TRIM[0], TRIM[1]],
          [TRIM[0], 6.0],
          [U1[0] - 2.7, 6.0 + 0.365],
        ],
        width: 0.3,
      },
      {
        points: [
          [U1[0] + 2.7, U1[1] - 1.905],
          [22.7, 4.15],
        ],
        width: 0.3,
      },
      {
        points: [
          [22.7, 2.25],
          [SENSOR_LEADS[0]![0], 2.25],
          [SENSOR_LEADS[0]![0], SENSOR_LEADS[0]![1]],
        ],
        width: 0.4,
      },
      {
        points: [
          [22.7, 9.85],
          [SENSOR_LEADS[3]![0] - 2.54, 9.85],
          [SENSOR_LEADS[1]![0], SENSOR_LEADS[1]![1]],
        ],
        width: 0.3,
      },
      {
        points: [
          [HEADER[0], HEADER_PINS[2]!.y],
          [7.4, 8.27],
          [7.4, 7.6],
          [U1[0] - 2.7, 7.6],
        ],
        width: 0.3,
        side: 'bottom',
      },
      {
        points: [
          [HEADER[0], HEADER_PINS[3]!.y],
          [12.2, 10.81],
          [12.2, 14.2 - 2.6],
          [SENSOR_LEADS[1]![0] - 4, 11.6],
          [SENSOR_LEADS[1]![0], SENSOR_LEADS[1]![1]],
        ],
        width: 0.3,
        side: 'bottom',
      },
    ],
    pours: [
      {
        outline: [
          [0.5, 0.5],
          [W - 0.5, 0.5],
          [W - 0.5, H - 0.5],
          [0.5, H - 0.5],
        ],
        side: 'bottom',
        net: 'GND',
        clearance: 0.4,
      },
    ],
    silk,
  };
}

const LAYOUT = buildLayout();

/** Layout point → BatchRoot space (board bottom at y = 0). */
const on = ([x, y]: Point, up = 0): Vec3 => {
  const [px, py, pz] = boardPoint(BOARD, [x, y]);
  return [px, py + up, pz];
};
const place = (at: Point, deg = 0, up = 0) => ({
  position: on(at, up),
  rotation: [0, (deg * Math.PI) / 180, 0] as Vec3,
});

const CHIP_ITEMS: ChipItem[] = CHIPS.map((c) => {
  const [x, , z] = on(c.at);
  return { at: [x, z], rot: -(c.deg ?? 0), size: '0805', kind: c.kind };
});

/** Cut along the long axis, through both windows of the sensor. */
const CUT_X = SENSOR[0] - W / 2;

const LIFT_LOW: Vec3 = [0, 18, 0];
const LIFT_TALL: Vec3 = [0, 28, 0];

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  const threshold = Math.min(1, Math.max(0, Number(p.threshold)));
  return {
    reflecting: p.reflecting === true,
    threshold: Number.isFinite(threshold) ? threshold : 0.5,
    beam: p.beam === true,
  };
};

export const meta: PartMeta = {
  id: 'line-sensor-module',
  label: 'Módulo sensor de linha infravermelho',
  category: 'sensores',
  summary:
    'Módulo de um canal com sensor infravermelho refletivo, comparador e trimpot de limiar: a saída digital (DO) muda quando a luz que volta do chão passa do limite, e a analógica (AO) dá a tensão do fototransistor.',
  defaults: { reflecting: false, threshold: 0.5, beam: true },
  controls: {
    reflecting: { kind: 'toggle', label: 'Chão branco embaixo (luz voltando)' },
    threshold: { kind: 'number', label: 'Trimpot do limiar', min: 0, max: 1, step: 0.05 },
    beam: { kind: 'toggle', label: 'Mostrar o feixe infravermelho' },
  },
  annotations: () => {
    const pin = (anchor: string, text: string, exploded?: boolean): PartAnnotation => ({
      at: [0, 0, 0],
      anchor,
      text,
      ...(exploded === undefined ? {} : { exploded }),
    });
    return [
      pin(
        'ls-emissor',
        'LED infravermelho (janela clara): ilumina o chão com uma luz que o olho não vê. A câmera do celular costuma mostrar o brilho',
      ),
      pin(
        'ls-receptor',
        'Fototransistor (janela escura): conduz mais quanto mais luz infravermelha volta do chão',
      ),
      pin(
        'ls-trimpot',
        'Trimpot do limiar: gire o parafuso para escolher a partir de quanto reflexo a saída digital muda',
      ),
      pin(
        'ls-comparador',
        'Comparador: compara a tensão do fototransistor com a do trimpot e liga ou desliga a saída DO',
      ),
      pin(
        'ls-leds',
        'LEDs de sinal: PWR acende com a alimentação; D0 mostra o estado da saída digital',
      ),
      pin(
        'ls-pinos',
        'Pinos: VCC (3,3 a 5 V), GND, DO (saída digital do comparador) e AO (tensão do fototransistor, para o conversor A/D)',
      ),
      pin(
        'ls-furo',
        'Furo de 3 mm para prender o módulo no chassi, com o sensor virado para o chão',
        true,
      ),
    ];
  },
  explode: true,
  cutaway: true,
  cut: { normal: [1, 0, 0], through: [CUT_X, 0, 0] },
  describe: (props) => {
    const p = resolve(props);
    return [
      'Módulo sensor de linha infravermelho (32 × 14 mm), placa azul, visto de costas para o chão. Numa ponta, o sensor refletivo: um bloco preto com duas janelas, a clara do LED infravermelho e a escura do fototransistor. No meio, o trimpot azul do limiar, o comparador de oito pinos e o furo de fixação. Na outra ponta, os pinos VCC, GND, DO e AO e dois LEDs pequenos.',
      p.reflecting
        ? 'Chão branco: a luz volta, o comparador muda e o LED D0 acende.'
        : 'Chão preto ou longe demais: quase nenhuma luz volta e o LED D0 fica apagado.',
      p.beam ? 'O feixe infravermelho aparece saindo do LED e voltando para o fototransistor.' : '',
    ]
      .filter(Boolean)
      .join(' ');
  },
  view: [0.55, 1.0, 0.95],
};

export default function LineSensorModule(props: LineSensorModuleProps) {
  const p = resolve(props as PartProps);
  return (
    <group position={[0, BASE, 0]}>
      <BatchRoot blocks={['all']} cutNormal={[1, 0, 0]} cutThrough={[CUT_X, 0, 0]}>
        <PrintedCircuitBoard layout={LAYOUT} />

        {/* Low tier: header, comparator, chip parts. */}
        <BakeLayer
          lift={LIFT_LOW}
          extras={
            <>
              <Anchor name="ls-pinos" position={on([HEADER[0], 3], 9)} />
              <Anchor name="ls-comparador" position={on(U1, 1.8)} />
              <Anchor name="ls-furo" position={on(HOLE, 0.2)} />
            </>
          }
        >
          <BakeBlock id="all">
            <BakePart {...place(HEADER, 90, -3)}>
              <PinHeader rows={1} pins={4} jumperAt={-1} />
            </BakePart>
            <BakePart {...place(U1, 90)}>
              <IcQfp package="soic" pins={8} code="393" dateCode="2412" />
            </BakePart>
            <BakePart position={[0, T, 0]}>
              <ChipParts items={CHIP_ITEMS} />
            </BakePart>
          </BakeBlock>
        </BakeLayer>

        {/* Chip LEDs (their own layer: they change with the state). */}
        <BakeLayer
          lift={LIFT_LOW}
          extras={
            <>
              <GlowSprite color="#ff3b30" intensity={0.6} size={5} position={on(LED_PWR, 1.2)} />
              <GlowSprite
                color="#36d16b"
                intensity={p.reflecting ? 0.7 : 0}
                size={5}
                position={on(LED_SIG, 1.2)}
              />
              <Anchor name="ls-leds" position={on(LED_PWR, SMD_LED_TOP + 0.6)} />
            </>
          }
        >
          <BakeBlock id="all">
            <BakePart {...place(LED_PWR)}>
              <SmdLed light="#ff3b30" lens="#f3d3cf" brightness={1} />
            </BakePart>
            <BakePart {...place(LED_SIG)}>
              <SmdLed light="#36d16b" lens="#d3f0dc" brightness={p.reflecting ? 1 : 0} />
            </BakePart>
          </BakeBlock>
        </BakeLayer>

        {/* Tall tier: trimmer and reflective sensor. */}
        <BakeLayer
          lift={LIFT_TALL}
          delay={0.1}
          extras={
            <>
              <Anchor name="ls-trimpot" position={on(TRIM, 10)} />
              <Anchor name="ls-emissor" position={on(WIN_LED, BODY.h + 0.6)} />
              <Anchor name="ls-receptor" position={on(WIN_PT, BODY.h + 0.6)} />
            </>
          }
        >
          <BakeBlock id="all">
            <BakePart {...place(TRIM, 0, -3.5)}>
              <Trimpot variant="multivoltas" ohms={10_000} rotation={p.threshold} label="LIMIAR" />
            </BakePart>
            <BakePart {...place(SENSOR, 90)}>
              <ReflectiveSensor />
            </BakePart>
          </BakeBlock>
        </BakeLayer>
      </BatchRoot>
      {p.beam && <Beam reflecting={p.reflecting} />}
    </group>
  );
}

/**
 * The reflective optical sensor, long side along X: black housing with a
 * divider between the two halves, the clear blue-tinted infrared LED dome
 * at +X and the black phototransistor dome at −X (placed turned 90°, +X
 * points to −y of the layout), standing on four leads.
 */
function ReflectiveSensor() {
  const half = BODY.y / 2;
  const housing = useDisposable(
    () =>
      mergeAll([
        // Outer walls with two round wells on top.
        box(BODY.y, BODY.h - 1.2, BODY.x, 0, 0.3, 0),
        box(BODY.y, 1.2, 0.9, 0, BODY.h - 0.9, BODY.x / 2 - 0.45),
        box(BODY.y, 1.2, 0.9, 0, BODY.h - 0.9, -BODY.x / 2 + 0.45),
        box(0.9, 1.2, BODY.x - 1.8, half - 0.45, BODY.h - 0.9, 0),
        box(0.9, 1.2, BODY.x - 1.8, -half + 0.45, BODY.h - 0.9, 0),
        box(1.0, 1.2, BODY.x - 1.8, 0, BODY.h - 0.9, 0),
      ]),
    [],
  );
  const dome = useDisposable(() => {
    const r = 1.5;
    const profile: [number, number][] = [[0, 0]];
    profile.push([r, 0]);
    for (let i = 0; i <= 8; i++) {
      const a = (Math.PI / 2) * (i / 8);
      profile.push([r * Math.cos(a), 1.2 + r * 0.6 * Math.sin(a)]);
    }
    return axialLathe(profile, 32);
  }, []);
  const leads = useDisposable(
    () =>
      mergeAll(
        [-1, 1].flatMap((sx) =>
          [-1, 1].map((sz) => box(0.5, 3.4, 0.5, sx * 2.54, -3.1, sz * 1.27)),
        ),
      ),
    [],
  );
  const domeY = BODY.h - 2.3;
  return (
    <group>
      <mesh geometry={housing}>
        <Material preset="absBlack" roughness={0.7} clip cutColor="#151516" />
      </mesh>
      <mesh geometry={dome} position={[2.55, domeY, 0]}>
        <Material color="#9fc3ff" roughness={0.08} transmission={0.6} clearcoat={1} clip />
      </mesh>
      <mesh geometry={dome} position={[-2.55, domeY, 0]}>
        <Material color="#141414" roughness={0.15} clearcoat={1} clip />
      </mesh>
      <mesh geometry={leads}>
        <Material preset="tin" />
      </mesh>
    </group>
  );
}

/** Infrared beam: from the LED up to a "floor" 3 mm above the windows and, if it reflects, back down. */
function Beam({ reflecting }: { reflecting: boolean }) {
  const ray = useDisposable(() => {
    const from = new Vector3(...on(WIN_LED, BODY.h - 0.8));
    const to = new Vector3(...on(WIN_PT, BODY.h - 0.8));
    const mid = from.clone().add(to).multiplyScalar(0.5);
    mid.y = T + BODY.h + 3;
    const up = new Vector3(0, 1, 0);
    const segment = (a: Vector3, b: Vector3) => {
      const dir = b.clone().sub(a);
      const g = new CylinderGeometry(0.35, 0.35, dir.length(), 10);
      g.applyQuaternion(new Quaternion().setFromUnitVectors(up, dir.clone().normalize()));
      const c = a.clone().add(b).multiplyScalar(0.5);
      return g.translate(c.x, c.y, c.z);
    };
    return mergeAll([segment(from, mid), ...(reflecting ? [segment(mid, to)] : [])]);
  }, [reflecting]);
  const { explode } = useView();
  const mesh = useRef<Mesh>(null);
  // The beam belongs to the assembled module: hide it while the parts fly apart.
  useFrame(() => {
    if (mesh.current) mesh.current.visible = (explode.current ?? 0) < 0.02;
  });
  return (
    <mesh ref={mesh} geometry={ray}>
      <meshBasicMaterial color="#ff4fd8" transparent opacity={0.45} depthWrite={false} />
    </mesh>
  );
}
