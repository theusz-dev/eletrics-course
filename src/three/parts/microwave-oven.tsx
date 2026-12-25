/* eslint-disable react-hooks/immutability -- React Three Fiber mutates three.js objects every frame; this React Compiler rule does not apply here (the compiler is not used). */
/**
 * Household microwave oven (about 20 L, 480 × 270 × 365 mm) with a transformer
 * power supply: high-voltage transformer (secondary around 2 kV), 1 µF
 * capacitor with the diode to the chassis (voltage doubler), magnetron with
 * its aluminium fins and the antenna in the waveguide, cooling fan, line fuse
 * on the filter board and the three door microswitches on their holder. The
 * upper hook of the door works the primary switch; the lower one works the
 * secondary (normally open) and the monitor (normally closed), which blows the
 * fuse if the other two weld shut. Sizes from typical ovens and magnetrons
 * (2.450 MHz, wavelength 122 mm); no brand.
 *
 * The simulation drives `door` (0..1), the contacts, `heating` and `blown`.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  CylinderGeometry,
  DoubleSide,
  Path,
  RepeatWrapping,
  ShaderMaterial,
  Shape,
  TorusGeometry,
  type BufferGeometry,
  type Group,
} from 'three';
import { formatNumber } from '../core/format';
import { useReducedMotion } from '../core/motion';
import { Anchor, Explode } from '../core/view';
import { emission, GlowSprite } from '../fx/glow';
import { Material } from '../materials/Material';
import {
  FONT_MONO,
  FONT_SANS,
  fitText,
  getNoiseTexture,
  useCanvasTexture,
} from '../materials/textures';
import { smoothPath, tube } from '../shapes/geometry';
import { useDisposable } from '../shapes/Wire';
import type { PartAnnotation, PartMeta, PartProps, Vec3 } from '../types';
import { boxBetween, rod } from './_appliance-b';
import {
  addRoundedRect,
  extrudeAlongX,
  extrudeAlongZ,
  mergeAll,
  roundedBox,
  roundedRectShape,
  screwHeadGeometry,
} from './_em-geometry';
import { Decal, useSmooth } from './_em-kit';
import { circle, polygon } from './_motor-geometry';
import { lathe, roundedRectShell } from './_power-shared';

export interface MicrowaveOvenProps {
  /** Door opening: 0 (closed) to 1. */
  door?: number;
  /** Primary door switch (normally open) closed. */
  primary?: boolean;
  /** Secondary door switch (normally open) closed. */
  secondary?: boolean;
  /** Monitor switch (normally closed) closed: short-circuits the supply. */
  monitor?: boolean;
  /** Magnetron working. Ignored with the door open or the fuse blown. */
  heating?: boolean;
  /** Line fuse blown. */
  blown?: boolean;
  /** Red zone around the high-voltage parts. */
  danger?: boolean;
  /** The whole oven, or only the door hooks and the switch holder. */
  show?: 'completo' | 'chaves';
}

const TAU = Math.PI * 2;
/** Cabinet, cavity and door (mm). */
const X0 = -240;
const X1 = 240;
const Y0 = 12;
const Y1 = 282;
const Z0 = -180;
const ZF = 160;
const CAV = { x0: -228, x1: 78, y0: 34, y1: 246, z0: -165 };
const DOOR_X1 = 106;
const HOOKS = [200, 85] as const;
const HOOK_X = 101;

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  const door = Math.min(Math.max(Number(p.door) || 0, 0), 1);
  const blown = p.blown === true;
  return {
    door,
    primary: p.primary === true,
    secondary: p.secondary === true,
    monitor: p.monitor === true,
    blown,
    heating: p.heating === true && door < 0.03 && !blown,
    danger: p.danger !== false,
    alone: p.show === 'chaves',
  };
};

export const meta: PartMeta = {
  id: 'microwave-oven',
  label: 'Forno de micro-ondas',
  category: 'saidas',
  summary:
    'Forno de micro-ondas aberto peça por peça: transformador, capacitor e diodo de alta tensão, magnetron, guia de onda, ventilador, fusível e as três microchaves da porta.',
  defaults: {
    door: 0,
    primary: true,
    secondary: true,
    monitor: false,
    heating: false,
    blown: false,
    danger: true,
    show: 'completo',
  },
  controls: {
    door: { kind: 'number', label: 'Abertura da porta', min: 0, max: 1, step: 0.05 },
    primary: { kind: 'toggle', label: 'Chave primária fechada' },
    secondary: { kind: 'toggle', label: 'Chave secundária fechada' },
    monitor: { kind: 'toggle', label: 'Chave monitora fechada' },
    heating: { kind: 'toggle', label: 'Aquecendo (porta fechada)' },
    blown: { kind: 'toggle', label: 'Fusível queimado' },
    danger: { kind: 'toggle', label: 'Mostrar a zona de alta tensão' },
    show: {
      kind: 'select',
      label: 'Mostrar',
      options: [
        { value: 'completo', label: 'Forno completo' },
        { value: 'chaves', label: 'Só as chaves da porta' },
      ],
    },
  },
  annotations: (props) => {
    const p = resolve(props);
    const at: Vec3 = [0, 0, 0];
    const state = (closed: boolean) => (closed ? 'fechada' : 'aberta');
    if (p.alone) {
      const notes: PartAnnotation[] = [
        { at, anchor: 'ganchos', text: 'Ganchos da porta' },
        { at, anchor: 'primaria', text: `Primária: ${state(p.primary)}` },
        { at, anchor: 'secundaria', text: `Secundária: ${state(p.secondary)}` },
        { at, anchor: 'monitora', text: `Monitora: ${state(p.monitor)}` },
        { at, anchor: 'suporte', text: 'Suporte das chaves' },
      ];
      return notes;
    }
    const notes: PartAnnotation[] = [
      { at, anchor: 'magnetron', text: 'Magnetron: gera as micro-ondas' },
      { at, anchor: 'guia', text: 'Guia de onda: leva até a cavidade' },
      { at, anchor: 'trafo', text: 'Transformador: cerca de 2.000 V' },
      { at, anchor: 'capacitor', text: 'Capacitor: guarda carga mesmo desligado' },
      { at, anchor: 'diodo', text: 'Diodo de alta tensão' },
      { at, anchor: 'fusivel', text: p.blown ? 'Fusível queimado' : 'Fusível de entrada' },
      { at, anchor: 'suporte', text: 'Três microchaves da porta' },
      { at, anchor: 'janela', text: 'Malha metálica: segura as ondas' },
    ];
    return notes;
  },
  explode: true,
  cutaway: true,
  // Slanted: takes only the side and the corner of the cabinet over the electrical compartment.
  cut: (props) =>
    resolve(props).alone
      ? { normal: [-1, 0, 0], through: [0.5, 0, 0] }
      : { normal: [-1, -0.55, 0], through: [235, 14, 0] },
  describe: (props) => {
    const p = resolve(props);
    const f = (closed: boolean) => (closed ? 'fechada' : 'aberta');
    const door =
      p.door < 0.03
        ? 'com a porta fechada'
        : `com a porta aberta (${formatNumber(Math.round(p.door * 100))} %)`;
    const keys = `chave primária ${f(p.primary)}, secundária ${f(p.secondary)} e monitora ${f(p.monitor)}`;
    if (p.alone)
      return `Trava da porta do micro-ondas ${door}: dois ganchos e três microchaves no suporte, ${keys}.`;
    return `Forno de micro-ondas ${door}, ${p.heating ? 'aquecendo' : 'sem aquecer'}, ${keys}, fusível ${p.blown ? 'queimado' : 'inteiro'}. O capacitor de alta tensão guarda carga perigosa mesmo com o plugue fora da tomada: não abra o gabinete.`;
  },
  view: [1.2, 0.6, 1.05],
  stage: { margin: 1.12 },
  animated: (props) => resolve(props).heating,
};

/** Rounded rectangle in the front view, from its corners. */
function rectXY(x0: number, y0: number, x1: number, y1: number, r: number): Shape {
  const s = new Shape();
  addRoundedRect(s, x1 - x0, y1 - y0, r, (x0 + x1) / 2, (y0 + y1) / 2);
  return s;
}
function cutXY(s: Shape, x0: number, y0: number, x1: number, y1: number, r: number): Shape {
  const hole = new Path();
  addRoundedRect(hole, x1 - x0, y1 - y0, r, (x0 + x1) / 2, (y0 + y1) / 2, true);
  s.holes.push(hole);
  return s;
}
const sheet = (s: Shape, z0: number, z1: number, bevel = 0) =>
  extrudeAlongZ(s, z1 - z0, bevel).translate(0, 0, (z0 + z1) / 2);
/** Extrusion along X of a section drawn as (z, y). */
const alongX = (s: Shape, x0: number, x1: number, bevel = 0) =>
  extrudeAlongX(s, x1 - x0, bevel)
    .rotateY(Math.PI)
    .translate((x0 + x1) / 2, 0, 0);

export default function MicrowaveOven(props: MicrowaveOvenProps) {
  const p = resolve(props as PartProps);
  if (p.alone)
    return (
      <group position={[-HOOK_X, -40, -130]}>
        <DoorStrip door={p.door} />
        <SwitchHolder {...p} spread />
      </group>
    );
  return (
    <group>
      <Chassis lit={p.heating || p.door > 0.03} />
      <Turntable turning={p.heating} />
      {p.heating && <Waves />}
      <Explode offset={[-130, 0, 130]}>
        <OvenDoor door={p.door} />
      </Explode>
      <Explode offset={[0, 270, 0]}>
        <Cover />
      </Explode>
      <Explode offset={[0, 0, 290]}>
        <ControlPanel heating={p.heating} dead={p.blown} />
      </Explode>
      <Explode offset={[165, 0, 150]}>
        <SwitchHolder {...p} />
      </Explode>
      <Explode offset={[270, 0, -20]}>
        <HighVoltage heating={p.heating} danger={p.danger} />
      </Explode>
      <Explode offset={[170, 110, 0]}>
        <FuseBoard blown={p.blown} />
      </Explode>
      <Explode offset={[60, 60, -110]}>
        <CoolingFan spinning={p.heating} />
      </Explode>
    </group>
  );
}

/** Cavity, base, back and front frame. */
function Chassis({ lit }: { lit: boolean }) {
  const metal = useDisposable(() => {
    const front = cutXY(rectXY(X0 + 3, Y0, X1 - 3, Y1 - 3, 6), CAV.x0, CAV.y0, CAV.x1, CAV.y1, 8);
    for (const y of HOOKS) cutXY(front, HOOK_X - 6, y - 11, HOOK_X + 6, y + 11, 2);
    // Fan grille in the back panel.
    const back = rectXY(X0 + 3, Y0, X1 - 3, Y1 - 3, 6);
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 9; j++) {
        const x = 118 + i * 11;
        const y = 142 + j * 11;
        if (Math.hypot(x - 162, y - 186) < 50) back.holes.push(circle(new Path(), 3.6, x, y, 10));
      }
    return mergeAll([
      sheet(front, ZF - 3, ZF),
      sheet(back, Z0, Z0 + 2),
      boxBetween([X0 + 3, Y0, Z0], [X1 - 3, Y0 + 2, ZF]),
    ]);
  }, []);
  const cavity = useDisposable(() => {
    const { x0, x1, y0, y1, z0 } = CAV;
    const ring = cutXY(rectXY(x0 - 1.5, y0 - 1.5, x1 + 1.5, y1 + 1.5, 9), x0, y0, x1, y1, 8);
    return mergeAll([sheet(ring, z0, ZF - 3), sheet(rectXY(x0, y0, x1, y1, 8), z0 - 1.5, z0)]);
  }, []);
  const mica = useDisposable(
    () => alongX(rectXY(-38, 150, 48, 218, 4), CAV.x1 - 1.4, CAV.x1 - 0.2, 0.3),
    [],
  );
  const feet = useDisposable(
    () =>
      mergeAll(
        [-200, 200].flatMap((x) =>
          [-145, 130].map((z) => new CylinderGeometry(11, 9, Y0, 24).translate(x, Y0 / 2, z)),
        ),
      ),
    [],
  );
  return (
    <group>
      <mesh geometry={metal}>
        <Material preset="zinc" color="#b9bec2" metalness={0.25} roughness={0.5} clip />
      </mesh>
      <mesh geometry={cavity}>
        <Material
          color="#e9ebe8"
          roughness={0.35}
          clearcoat={0.4}
          clip
          {...emission('#ffd79a', lit ? 1 : 0, 0.16)}
        />
      </mesh>
      <mesh geometry={mica}>
        <Material color="#b9a27a" roughness={0.6} />
      </mesh>
      <mesh geometry={feet}>
        <Material preset="rubber" />
      </mesh>
      <pointLight
        position={[40, 215, -20]}
        color="#ffdca0"
        intensity={lit ? 1.5 : 0}
        distance={420}
        decay={0}
      />
    </group>
  );
}

function Turntable({ turning }: { turning: boolean }) {
  const ref = useRef<Group>(null);
  const reduced = useReducedMotion();
  useFrame((_, dt) => {
    // 5 to 6 rpm in real ovens; three times faster to be noticed.
    if (turning && ref.current)
      ref.current.rotation.y += Math.min(dt, 0.05) * TAU * (reduced ? 0.05 : 0.28);
  });
  const plate = useDisposable(
    () =>
      lathe(
        [
          [0, 0],
          [96, 0],
          [122, 9],
          [128, 10],
          [128, 12.5],
          [121, 12],
          [95, 4.5],
          [0, 4.5],
        ],
        72,
      ),
    [],
  );
  const mug = useDisposable(
    () =>
      mergeAll([
        lathe(
          [
            [0, 0],
            [34, 0],
            [37, 3],
            [39, 92],
            [37.5, 93.5],
            [35.5, 92],
            [34, 78],
            [0, 78],
          ],
          48,
        ),
        new TorusGeometry(24, 5, 12, 28, Math.PI * 1.1)
          .rotateZ(-Math.PI / 2 - 0.15)
          .translate(37, 48, 0),
      ]).translate(18, 4.5, 12),
    [],
  );
  return (
    <group position={[(CAV.x0 + CAV.x1) / 2, CAV.y0 + 8, 0]} ref={ref}>
      <mesh position={[0, -4, 0]}>
        <cylinderGeometry args={[14, 16, 8, 24]} />
        <Material preset="nylonNatural" />
      </mesh>
      <mesh geometry={plate} userData={{ noShadow: true }}>
        <Material color="#bfe0dc" roughness={0.06} transparent opacity={0.5} />
      </mesh>
      <mesh geometry={mug}>
        <Material color="#2f7f95" roughness={0.2} clearcoat={0.8} />
      </mesh>
    </group>
  );
}

const WAVE_VERTEX = /* glsl */ `
uniform float uTime;
varying float vFade;
void main() {
  vec3 p = position;
  float along = (${CAV.x1.toFixed(1)} - p.x);
  float ends = smoothstep(15.0, 80.0, along) * smoothstep(0.0, 60.0, p.x - ${CAV.x0.toFixed(1)});
  p.y += 15.0 * sin(along * ${(TAU / 122).toFixed(5)} - uTime + p.z * 0.03) * ends;
  vFade = ends;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const WAVE_FRAGMENT = /* glsl */ `
varying float vFade;
void main() { gl_FragColor = vec4(1.0, 0.36, 0.05, 0.5 * vFade); }`;

/** Waves of 122 mm entering the cavity from the waveguide. */
function Waves() {
  const reduced = useReducedMotion();
  const geometry = useDisposable(
    () =>
      mergeAll(
        [-90, -30, 30, 90].flatMap((z) =>
          [125, 165].map((y) =>
            tube(
              smoothPath([
                [CAV.x1 - 2, y, z * 0.35],
                [CAV.x1 - 60, y, z * 0.8],
                [CAV.x1 - 150, y, z],
                [CAV.x0 + 6, y, z],
              ]),
              1.7,
              { radial: 6, segments: 90 },
            ),
          ),
        ),
      ),
    [],
  );
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { uTime: { value: 0 } },
        vertexShader: WAVE_VERTEX,
        fragmentShader: WAVE_FRAGMENT,
        transparent: true,
        depthWrite: false,
        // Shown through the door, which stays closed while the oven heats.
        depthTest: false,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  useFrame((_, dt) => {
    material.uniforms.uTime!.value += Math.min(dt, 0.05) * (reduced ? 0.5 : 3.2);
  });
  return (
    <mesh geometry={geometry} material={material} renderOrder={20} userData={{ noShadow: true }} />
  );
}

/** Hook of the door latch, in the plane x = 0: comes out of z = 0 towards −Z. */
function hookGeometry(): BufferGeometry {
  const s = polygon(new Shape(), [
    [2, -8],
    [2, 8],
    [-26, 6],
    [-31, 3],
    [-34, -3],
    [-32, -8.5],
    [-25, -8.5],
    [-23, -3.5],
    [-8, -5],
  ]);
  return alongX(s, -3, 3, 0.8);
}

function OvenDoor({ door }: { door: number }) {
  const ref = useRef<Group>(null);
  useSmooth([door], ([open = 0]) => {
    if (ref.current) ref.current.rotation.y = -open * 1.75;
  });
  // In the frame of the hinge (x = X0, z = ZF).
  const w = DOOR_X1 - X0;
  const frame = useDisposable(
    () => sheet(cutXY(rectXY(0, Y0, w, Y1, 7), 40, 58, w - 70, 236, 10), 1.5, 25, 3),
    [],
  );
  const inner = useDisposable(
    () => sheet(cutXY(rectXY(10, Y0 + 12, w - 10, Y1 - 12, 8), 40, 58, w - 70, 236, 10), 0, 3, 0.8),
    [],
  );
  const glass = useDisposable(() => sheet(rectXY(34, 52, w - 64, 242, 10), 21, 23.4), []);
  const handle = useDisposable(
    () =>
      mergeAll([
        roundedBox(12, 170, 9, 4, 2).translate(w - 30, 62, 44),
        roundedBox(10, 14, 24, 3, 1).translate(w - 30, 72, 34),
        roundedBox(10, 14, 24, 3, 1).translate(w - 30, 208, 34),
      ]),
    [],
  );
  const hooks = useDisposable(
    () => mergeAll(HOOKS.map((y) => hookGeometry().translate(HOOK_X - X0, y, 0))),
    [],
  );
  const mesh = useCanvasTexture(
    (ctx, W, H) => {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#17191c';
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'destination-out';
      const n = 4;
      const d = W / n;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          ctx.beginPath();
          ctx.arc((i + 0.5) * d, (j + 0.5) * d, d * 0.38, 0, TAU);
          ctx.fill();
        }
    },
    'microondas-malha',
    { width: 128, height: 128 },
  );
  const tiled = useDisposable(() => {
    const t = mesh.clone();
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(18, 13);
    t.needsUpdate = true;
    return t;
  }, [mesh.uuid]);
  return (
    <group position={[X0, 0, ZF]} ref={ref}>
      <mesh geometry={frame}>
        <Material color="#15171a" roughness={0.16} clearcoat={0.9} />
      </mesh>
      <mesh geometry={inner}>
        <Material preset="absDark" color="#4a4e53" roughness={0.45} />
      </mesh>
      <mesh position={[(w - 30) / 2, 147, 6]} userData={{ noShadow: true }}>
        <planeGeometry args={[w - 104, 184]} />
        <Material map={tiled} color="#ffffff" transparent side={DoubleSide} roughness={0.5} />
      </mesh>
      <mesh geometry={glass} userData={{ noShadow: true }}>
        <Material color="#20262b" roughness={0.05} transparent opacity={0.34} depthWrite={false} />
      </mesh>
      <mesh geometry={handle}>
        <Material preset="chrome" color="#c6cbd0" roughness={0.22} />
      </mesh>
      <mesh geometry={hooks}>
        <Material preset="absWhite" color="#e8a53a" roughness={0.45} />
      </mesh>
      <Anchor name="janela" position={[110, 190, 24]} />
    </group>
  );
}

/** Painted steel cover: top and both sides in one folded sheet. */
function Cover() {
  const geometry = useDisposable(() => {
    const t = 1.6;
    const s = new Shape();
    const r = 9;
    s.moveTo(X0, Y0);
    s.lineTo(X0 + t, Y0);
    s.lineTo(X0 + t, Y1 - r);
    s.absarc(X0 + r, Y1 - r, r - t, Math.PI, Math.PI / 2, true);
    s.lineTo(X1 - r, Y1 - t);
    s.absarc(X1 - r, Y1 - r, r - t, Math.PI / 2, 0, true);
    s.lineTo(X1 - t, Y0);
    s.lineTo(X1, Y0);
    s.lineTo(X1, Y1 - r);
    s.absarc(X1 - r, Y1 - r, r, 0, Math.PI / 2, false);
    s.lineTo(X0 + r, Y1);
    s.absarc(X0 + r, Y1 - r, r, Math.PI / 2, Math.PI, false);
    s.closePath();
    return sheet(s, Z0, ZF);
  }, []);
  const slots = useDisposable(
    () =>
      mergeAll(
        Array.from({ length: 11 }, (_, i) =>
          boxBetween([X1 - 0.4, 60, -140 + i * 9], [X1 + 0.15, 96, -136 + i * 9]),
        ),
      ),
    [],
  );
  return (
    <group>
      <mesh geometry={geometry}>
        <Material
          preset="absWhite"
          color="#d7dadc"
          roughness={0.38}
          clearcoat={0.4}
          clip
          cutColor="#8d9296"
        />
      </mesh>
      <mesh geometry={slots}>
        <Material color="#1c1e20" roughness={0.9} clip />
      </mesh>
    </group>
  );
}

function ControlPanel({ heating, dead }: { heating: boolean; dead: boolean }) {
  const cx = (DOOR_X1 + 2 + X1) / 2;
  const body = useDisposable(() => sheet(rectXY(DOOR_X1 + 2, Y0, X1, Y1, 7), ZF, 185, 3), []);
  const board = useDisposable(() => boxBetween([DOOR_X1 + 14, 60, 142], [X1 - 14, 250, 143.6]), []);
  const parts = useDisposable(
    () =>
      mergeAll([
        roundedBox(28, 22, 16, 1.5)
          .rotateX(-Math.PI / 2)
          .translate(150, 100, 142),
        roundedBox(20, 16, 15, 1.5)
          .rotateX(-Math.PI / 2)
          .translate(190, 95, 142),
        boxBetween([150, 160, 138], [185, 169, 142]),
        new CylinderGeometry(6, 6, 16, 20).rotateX(Math.PI / 2).translate(135, 140, 134),
        new CylinderGeometry(6, 6, 16, 20).rotateX(Math.PI / 2).translate(210, 140, 134),
      ]),
    [],
  );
  const keys = useCanvasTexture(
    (ctx, w, h) => {
      const key = (x: number, y: number, kw: number, kh: number, t: string, fill: string) => {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.roundRect(x, y, kw, kh, 12);
        ctx.fill();
        ctx.fillStyle = '#f2f4f5';
        fitText(ctx, t, x + kw / 2, y + kh / 2, kw * 0.8, kh * 0.5, {
          weight: 700,
          family: FONT_SANS,
        });
      };
      const gap = 14;
      const kw = (w - gap * 4) / 3;
      const kh = (h - gap * 7) / 6;
      const at = (c: number, r: number) => [gap + c * (kw + gap), gap + r * (kh + gap)] as const;
      ['PIPOCA', 'PRATO', 'BEBIDA'].forEach((t, i) => key(...at(i, 0), kw, kh, t, '#3d5563'));
      ['1', '2', '3', '4', '5', '6', '7', '8', '9'].forEach((t, i) =>
        key(...at(i % 3, 1 + Math.floor(i / 3)), kw, kh, t, '#2e3338'),
      );
      key(...at(0, 4), kw, kh, 'POT.', '#2e3338');
      key(...at(1, 4), kw, kh, '0', '#2e3338');
      key(...at(2, 4), kw, kh, 'RELÓGIO', '#2e3338');
      const half = (w - gap * 3) / 2;
      const y = at(0, 5)[1];
      key(gap, y, half, kh, 'CANCELAR', '#8a2f29');
      key(gap * 2 + half, y, half, kh, 'LIGAR', '#2c7a4b');
    },
    'microondas-teclado',
    { width: 448, height: 600, fonts: [`700 40px ${FONT_SANS}`] },
  );
  const text = dead ? '' : heating ? '1:30' : '12:00';
  const display = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#06100d';
      ctx.fillRect(0, 0, w, h);
      if (!text) return;
      ctx.fillStyle = '#6dffc4';
      fitText(ctx, text, w / 2, h * 0.53, w * 0.8, h * 0.72, { weight: 700, family: FONT_MONO });
    },
    `microondas-visor|${text}`,
    { width: 384, height: 128, fonts: [`700 40px ${FONT_MONO}`] },
  );
  return (
    <group>
      <mesh geometry={body}>
        <Material color="#15171a" roughness={0.18} clearcoat={0.8} />
      </mesh>
      <mesh geometry={board}>
        <Material preset="phenolic" color="#b8874a" />
      </mesh>
      <mesh geometry={parts}>
        <Material preset="absBlack" color="#25282c" />
      </mesh>
      <mesh position={[cx, 247, 185.2]}>
        <planeGeometry args={[104, 32]} />
        <Material
          color="#0a1210"
          map={display}
          emissive="#ffffff"
          emissiveMap={display}
          emissiveIntensity={1.6}
          roughness={0.2}
        />
      </mesh>
      <Decal map={keys} width={112} height={150} position={[cx, 145, 185.2]} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Door latch and microswitches                                         */
/* ------------------------------------------------------------------ */

/** Slice of the door with the two hooks, for the enlarged view. */
function DoorStrip({ door }: { door: number }) {
  const ref = useRef<Group>(null);
  useSmooth([door], ([open = 0]) => {
    if (ref.current) {
      ref.current.position.z = open * 62;
      ref.current.rotation.y = -open * 0.22;
    }
  });
  const strip = useDisposable(() => sheet(rectXY(74, 40, 112, 250, 5), ZF + 1, ZF + 24, 3), []);
  const hooks = useDisposable(
    () => mergeAll(HOOKS.map((y) => hookGeometry().translate(HOOK_X, y, ZF))),
    [],
  );
  const frame = useDisposable(() => {
    const s = rectXY(78, 40, 116, 250, 3);
    for (const y of HOOKS) cutXY(s, HOOK_X - 6, y - 11, HOOK_X + 6, y + 11, 2);
    return sheet(s, ZF - 4, ZF - 1);
  }, []);
  return (
    <>
      <mesh geometry={frame}>
        <Material preset="zinc" color="#b9bec2" metalness={0.25} roughness={0.5} clip />
      </mesh>
      <Explode offset={[0, 0, 55]}>
        <group ref={ref}>
          <mesh geometry={strip}>
            <Material color="#15171a" roughness={0.2} clearcoat={0.8} clip cutColor="#45494e" />
          </mesh>
          <mesh geometry={hooks}>
            <Material preset="absWhite" color="#e8a53a" roughness={0.45} clip cutColor="#b87a1e" />
          </mesh>
          <Anchor name="ganchos" position={[HOOK_X + 3, HOOKS[0], ZF - 8]} />
        </group>
      </Explode>
    </>
  );
}

const SWITCHES = [
  { id: 'primaria', label: 'PRIMÁRIA', y: 222, flip: false, nc: false, color: '#3f6f9f' },
  { id: 'secundaria', label: 'SECUNDÁRIA', y: 107, flip: false, nc: false, color: '#5a6067' },
  { id: 'monitora', label: 'MONITORA', y: 63, flip: true, nc: true, color: '#a5542c' },
] as const;

function SwitchHolder({
  primary,
  secondary,
  monitor,
  spread = false,
}: {
  primary: boolean;
  secondary: boolean;
  monitor: boolean;
  /** Switches come off the holder in the exploded view. */
  spread?: boolean;
}) {
  const closed = [primary, secondary, monitor];
  const holder = useDisposable(() => {
    const plate = rectXY(50, 40, ZF - 4, 250, 5);
    cutXY(plate, 64, 150, 142, 178, 5);
    return mergeAll([
      alongX(plate, 92, 95, 0.6),
      // Guides of the hooks and the edge of the holder.
      ...HOOKS.flatMap((y) => [boxBetween([95, y - 14, 128], [106, y - 11.5, ZF - 4])]),
      boxBetween([95, 40, 50], [101, 250, 53]),
      boxBetween([95, 40, ZF - 7], [107, 47, ZF - 4]),
      boxBetween([95, 243, ZF - 7], [107, 250, ZF - 4]),
    ]);
  }, []);
  const print = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#1d2a33';
      // The holder is 210 mm high; z runs to the left of the texture.
      for (const s of SWITCHES)
        fitText(ctx, s.label, w / 2, h * (1 - (s.y - 40) / 210), w * 0.76, h * 0.045, {
          weight: 800,
          family: FONT_SANS,
        });
    },
    'microondas-suporte',
    { width: 256, height: 1024, fonts: [`800 40px ${FONT_SANS}`] },
  );
  const screws = useDisposable(
    () =>
      mergeAll(
        SWITCHES.flatMap((s) =>
          [-10.5, 10.5].map((dz) =>
            screwHeadGeometry(2.6, 1.6, 'cruz')
              .rotateZ(-Math.PI / 2)
              .translate(108, s.y + (s.flip ? -5 : 5), 118 + dz),
          ),
        ),
      ),
    [],
  );
  return (
    <group>
      <mesh geometry={holder}>
        <Material preset="absWhite" color="#e3e6e4" roughness={0.5} />
      </mesh>
      <Decal
        map={print}
        width={42}
        height={210}
        position={[95.1, 145, 74]}
        rotation={[0, Math.PI / 2, 0]}
      />
      <Explode offset={spread ? [48, 0, 0] : [0, 0, 0]}>
        {SWITCHES.map((s, i) => (
          <group
            key={s.id}
            position={[95.2, s.y, 118]}
            rotation={s.flip ? [Math.PI, 0, 0] : [0, 0, 0]}
          >
            <Microswitch closed={closed[i]!} pressed={closed[i]! !== s.nc} color={s.color} />
            <Anchor name={s.id} position={[12, 2, 0]} />
          </group>
        ))}
        <mesh geometry={screws}>
          <Material preset="steel" />
        </mesh>
      </Explode>
      <Anchor name="suporte" position={[96, 164, 58]} />
    </group>
  );
}

/**
 * Snap-action switch, 28 × 16 × 11 mm, open on its +X side to show the
 * contacts. The lever hangs below, hinged at the back (−Z).
 */
function Microswitch({
  closed,
  pressed,
  color,
}: {
  closed: boolean;
  pressed: boolean;
  color: string;
}) {
  const lever = useRef<Group>(null);
  const button = useRef<Group>(null);
  const blade = useRef<Group>(null);
  useSmooth(
    [pressed ? 1 : 0, closed ? 1 : 0],
    ([down = 0, on = 0]) => {
      if (lever.current) lever.current.rotation.x = 0.3 * (1 - down);
      if (button.current) button.current.position.y = -2.2 * (1 - down);
      if (blade.current) blade.current.rotation.x = 0.26 * (1 - on);
    },
    18,
  );
  const body = useDisposable(() => {
    const ring = cutXY(rectXY(-14, -8, 14, 8, 1.4), -12, -4.6, 12, 3.2, 1);
    return mergeAll([alongX(ring, 2, 11, 0.4), alongX(rectXY(-14, -8, 14, 8, 1.4), 0, 2.2, 0.4)]);
  }, []);
  const tabs = useDisposable(
    () =>
      mergeAll([
        boxBetween([5, 8, -11], [5.8, 17, -6]),
        boxBetween([5, 8, 6], [5.8, 17, 11]),
        boxBetween([5, 1.4, 5.5], [9, 3.2, 11.5]),
        boxBetween([5, -4, -11.6], [9, 3.2, -10]),
      ]),
    [],
  );
  const arm = useDisposable(
    () =>
      mergeAll([
        boxBetween([3, -0.4, 0], [8, 0.4, 27]),
        new CylinderGeometry(2.2, 2.2, 5, 18).rotateZ(Math.PI / 2).translate(5.5, -1.4, 27),
      ]),
    [],
  );
  const tone = closed ? '#29c46a' : '#c9ced2';
  return (
    <group>
      <mesh geometry={body}>
        <Material preset="pbtBlack" color={color} roughness={0.45} clip />
      </mesh>
      <mesh geometry={tabs}>
        <Material preset="brass" color="#e3c887" />
      </mesh>
      {/* Moving contact: green when it touches. */}
      <group ref={blade} position={[7, -0.2, -10]}>
        <mesh position={[0, 0, 9.5]}>
          <boxGeometry args={[3.4, 1, 19]} />
          <Material
            color={tone}
            roughness={0.35}
            metalness={closed ? 0.1 : 0.7}
            emissive={closed ? '#17a650' : '#000000'}
            emissiveIntensity={closed ? 0.7 : 0}
          />
        </mesh>
        <mesh position={[0, 1, 18]}>
          <cylinderGeometry args={[1.7, 1.7, 1.3, 16]} />
          <Material preset="nickel" color="#f4f1ea" />
        </mesh>
      </group>
      <group ref={button}>
        <mesh position={[5.5, -8.4, 0]}>
          <cylinderGeometry args={[1.6, 1.6, 3, 14]} />
          <Material preset="absRed" />
        </mesh>
      </group>
      <group ref={lever} position={[0, -10.4, -13]}>
        <mesh geometry={arm}>
          <Material preset="steel" color="#d3d6d9" roughness={0.25} />
        </mesh>
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Electrical compartment                                               */
/* ------------------------------------------------------------------ */

const MAG: Vec3 = [0, 180, 5];
const TRAFO: Vec3 = [160, 62, 48];
const CAP: Vec3 = [168, 16, -78];

function HighVoltage({ heating, danger }: { heating: boolean; danger: boolean }) {
  const noise = getNoiseTexture();
  // Core: outline in (z, y), stacked along X; the centre leg runs along Z.
  const core = useDisposable(() => {
    const s = roundedRectShape(92, 92, 1.5);
    for (const k of [-1, 1]) {
      const hole = new Path();
      addRoundedRect(hole, 60, 15, 0.8, 0, k * 22.5, true);
      s.holes.push(hole);
    }
    return mergeAll([
      alongX(s, -28, 28, 0.4),
      // Weld beads across the stack and the mounting feet.
      ...[-24, 24].flatMap((z) => [
        rod([-28, 46, z], [28, 46, z], 1.6, 8),
        rod([-28, -46, z], [28, -46, z], 1.6, 8),
      ]),
      boxBetween([-36, -48, -50], [36, -46, -30]),
      boxBetween([-36, -48, 30], [36, -46, 50]),
    ]);
  }, []);
  const coil = (z0: number, z1: number, build: number) =>
    roundedRectShell(58 + 2 * build, 32 + 2 * build, build * 0.9, z0, z1, build, 6).rotateX(
      Math.PI / 2,
    );
  const primary = useDisposable(() => coil(2.5, 28.5, 12.5), []);
  const secondary = useDisposable(() => coil(-28.5, -4, 12.5), []);
  const bands = useDisposable(
    () => mergeAll([coil(-1.8, 0.4, 13.2), coil(-20, -13, 12.9), coil(12, 19, 12.9)]),
    [],
  );
  const tabs = useDisposable(
    () =>
      mergeAll([
        boxBetween([42, 12, 8], [43, 24, 14]),
        boxBetween([42, 12, 18], [43, 24, 24]),
        boxBetween([42, 12, -20], [43, 24, -13]),
      ]),
    [],
  );

  const can = useDisposable(
    () => roundedBox(34, 88, 54, 16.5, 1.6).translate(CAP[0], CAP[1], CAP[2]),
    [],
  );
  const canTop = useDisposable(
    () =>
      mergeAll(
        [-13, 13].flatMap((dz) => [
          new CylinderGeometry(5, 6.5, 9, 20).translate(CAP[0], CAP[1] + 92, CAP[2] + dz),
        ]),
      ),
    [],
  );
  const capPrint = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#1c2023';
      fitText(ctx, '1,00 µF ±3 %', w / 2, h * 0.24, w * 0.92, h * 0.2, { weight: 800 });
      fitText(ctx, '2100 V~ 50/60 Hz', w / 2, h * 0.47, w * 0.92, h * 0.15, { weight: 700 });
      ctx.fillStyle = '#a81f17';
      fitText(ctx, 'PERIGO: GUARDA CARGA', w / 2, h * 0.76, w * 0.94, h * 0.16, { weight: 800 });
    },
    'microondas-capacitor',
    { width: 384, height: 256, fonts: [`800 40px ${FONT_SANS}`] },
  );

  // Diode from the capacitor terminal to the chassis.
  const dA: Vec3 = [CAP[0] + 4, CAP[1] + 97, CAP[2] - 13];
  const dB: Vec3 = [204, 16, -110];
  const diode = useDisposable(() => rod([194, 82, -112], [198, 56, -113], 4.4, 24), []);
  const bare = useDisposable(
    () =>
      mergeAll([
        tube(smoothPath([dA, [184, 113, -98], [192, 98, -110], [194, 82, -112]]), 0.9, {
          radial: 8,
        }),
        tube(smoothPath([[198, 56, -113], [201, 38, -113], dB]), 0.9, { radial: 8 }),
        // Quick-connect tabs of the capacitor and the ground ring.
        ...[-13, 13].map((dz) =>
          boxBetween(
            [CAP[0] - 3.2, CAP[1] + 95, CAP[2] + dz - 0.4],
            [CAP[0] + 3.2, CAP[1] + 107, CAP[2] + dz + 0.4],
          ),
        ),
        new CylinderGeometry(5.5, 5.5, 1.2, 20).translate(dB[0], 15, dB[2]),
        screwHeadGeometry(3.6, 2.4, 'cruz').translate(dB[0], 15.5, dB[2]),
      ]),
    [],
  );
  const wires = useDisposable(
    () =>
      mergeAll(
        (
          [
            // Secondary → capacitor.
            [
              [202.5, 84, 31],
              [205, 100, 10],
              [196, 118, -30],
              [172, 122, -58],
              [CAP[0], 122, CAP[2] + 13],
            ],
            // Capacitor → magnetron.
            [
              [CAP[0], 122, CAP[2] - 13],
              [186, 138, -74],
              [204, 158, -40],
              [198, 172, -12],
              [188, 176, -4],
            ],
            // Filament winding → magnetron.
            [
              [197, 72, 20],
              [212, 96, 22],
              [212, 140, 18],
              [202, 172, 14],
              [188, 176, 12],
            ],
          ] as Vec3[][]
        ).map((points) => tube(smoothPath(points), 2, { radial: 8, segments: 50 })),
      ),
    [],
  );

  // Magnetron along X: antenna in the waveguide, magnets and fins in the yoke, filter box.
  const guide = useDisposable(() => {
    const s = rectXY(-44, 146, 54, 222, 3);
    return mergeAll([
      alongX(cutXY(s, -41, 149, 51, 219, 2), 80, 101),
      alongX(cutXY(rectXY(-44, 146, 54, 222, 3), -13, 162, 23, 198, 17.5), 101, 102.4),
    ]);
  }, []);
  const yoke = useDisposable(
    () =>
      mergeAll([
        boxBetween([103, 137, -42], [105.4, 223, 52]),
        boxBetween([160, 137, -42], [162.4, 223, 52]),
        boxBetween([103, 137, -42], [162.4, 139.4, 52]),
        boxBetween([103, 220.6, -42], [162.4, 223, 52]),
        // Filter box over the cathode terminals.
        roundedBox(56, 26, 62, 4, 1)
          .rotateZ(-Math.PI / 2)
          .translate(162.4, MAG[1], MAG[2]),
      ]),
    [],
  );
  const magnets = useDisposable(
    () =>
      mergeAll([
        // Connector of the cathode.
        roundedBox(26, 9, 34, 2, 0.8)
          .rotateZ(-Math.PI / 2)
          .translate(188, MAG[1] - 4, MAG[2]),
        ...[106, 147].map((x) =>
          lathe(
            [
              [11, 0],
              [27, 0],
              [28, 1],
              [28, 11],
              [27, 12],
              [11, 12],
              [11, 0],
            ],
            40,
          )
            .rotateZ(-Math.PI / 2)
            .translate(x, MAG[1], MAG[2]),
        ),
      ]),
    [],
  );
  const fins = useDisposable(
    () =>
      mergeAll(
        Array.from({ length: 6 }, (_, i) =>
          boxBetween([120 + i * 4.8, 139.6, -38], [121 + i * 4.8, 220.4, 48]),
        ),
      ),
    [],
  );
  const antenna = useDisposable(
    () =>
      lathe(
        [
          [0, 0],
          [10, 0],
          [10, 8],
          [7.5, 9],
          [7.5, 20],
          [6, 22.5],
          [0, 22.5],
        ],
        32,
      )
        .rotateZ(Math.PI / 2)
        .translate(105, MAG[1], MAG[2]),
    [],
  );
  const zone = useDisposable(() => boxBetween([103.5, 15, -120], [219, 227, 102]), []);
  const zoneEdges = useDisposable(() => {
    const [x0, x1, y0, y1, z0, z1] = [103.5, 219, 15, 227, -120, 102];
    const list: BufferGeometry[] = [];
    for (const y of [y0, y1])
      for (const z of [z0, z1]) list.push(rod([x0, y, z], [x1, y, z], 0.7, 5));
    for (const x of [x0, x1])
      for (const z of [z0, z1]) list.push(rod([x, y0, z], [x, y1, z], 0.7, 5));
    for (const x of [x0, x1])
      for (const y of [y0, y1]) list.push(rod([x, y, z0], [x, y, z1], 0.7, 5));
    return mergeAll(list);
  }, []);
  const sign = useCanvasTexture(
    (ctx, w, h) => {
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(w / 2, h * 0.1);
      ctx.lineTo(w * 0.92, h * 0.86);
      ctx.lineTo(w * 0.08, h * 0.86);
      ctx.closePath();
      ctx.lineWidth = w * 0.1;
      ctx.strokeStyle = '#15171a';
      ctx.stroke();
      ctx.fillStyle = '#ffc814';
      ctx.fill();
      ctx.fillStyle = '#15171a';
      ctx.beginPath();
      (
        [
          [0.56, 0.28],
          [0.4, 0.57],
          [0.5, 0.57],
          [0.44, 0.8],
          [0.62, 0.49],
          [0.51, 0.49],
        ] as const
      ).forEach(([x, y], i) => (i ? ctx.lineTo(x * w, y * h) : ctx.moveTo(x * w, y * h)));
      ctx.closePath();
      ctx.fill();
    },
    'microondas-perigo',
    { width: 256, height: 256 },
  );

  return (
    <group>
      <group position={TRAFO}>
        <mesh geometry={core}>
          <Material preset="siliconSteel" color="#6c7075" roughnessMap={noise} />
        </mesh>
        <mesh geometry={primary}>
          <Material preset="magnetWire" color="#c0673a" />
        </mesh>
        <mesh geometry={secondary}>
          <Material preset="magnetWire" color="#8f3f22" />
        </mesh>
        <mesh geometry={bands}>
          <Material preset="paper" color="#e9dcb4" />
        </mesh>
        <mesh geometry={tabs}>
          <Material preset="tin" />
        </mesh>
        <Anchor name="trafo" position={[42, 0, 16]} />
      </group>

      <mesh geometry={can}>
        <Material preset="aluminum" roughness={0.4} />
      </mesh>
      <mesh geometry={canTop}>
        <Material preset="ceramicWhite" color="#d9d2c2" />
      </mesh>
      <Decal
        map={capPrint}
        width={46}
        height={32}
        position={[CAP[0] + 17.3, CAP[1] + 48, CAP[2]]}
        rotation={[0, Math.PI / 2, 0]}
      />
      <Anchor name="capacitor" position={[CAP[0] + 17, CAP[1] + 20, CAP[2]]} />
      <mesh geometry={diode}>
        <Material preset="epoxyBlack" />
      </mesh>
      <mesh geometry={bare}>
        <Material preset="tin" />
      </mesh>
      <Anchor name="diodo" position={[200, 68, -112]} />
      <mesh geometry={wires}>
        <Material preset="siliconeRubber" color="#b3241d" roughness={0.55} />
      </mesh>

      <mesh geometry={guide}>
        <Material preset="zinc" color="#aeb3b7" side={DoubleSide} />
      </mesh>
      <Anchor name="guia" position={[91, 222, 20]} />
      <mesh geometry={yoke}>
        <Material preset="zinc" color="#d0d4d7" roughness={0.35} roughnessMap={noise} />
      </mesh>
      <mesh geometry={magnets}>
        <Material preset="ferrite" />
      </mesh>
      <mesh geometry={fins}>
        <Material preset="aluminum" {...emission('#ff5a1c', heating ? 1 : 0, 0.55)} />
      </mesh>
      <mesh position={[133, MAG[1], MAG[2]]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[19, 19, 27, 36]} />
        <Material preset="copper" {...emission('#ff6a1e', heating ? 1 : 0, 5)} />
      </mesh>
      <mesh geometry={antenna}>
        <Material preset="copper" color="#e8c9a0" {...emission('#ff7a2a', heating ? 1 : 0, 1.2)} />
      </mesh>
      <GlowSprite
        color="#ff7a2a"
        intensity={heating ? 0.7 : 0}
        size={130}
        position={[133, MAG[1], MAG[2] + 50]}
        always
      />
      <Anchor name="magnetron" position={[134, MAG[1] + 43, MAG[2] + 30]} />

      {danger && (
        <>
          <mesh geometry={zone} renderOrder={6} userData={{ noShadow: true }}>
            <meshBasicMaterial color="#ff2a1a" transparent opacity={0.022} depthWrite={false} />
          </mesh>
          <mesh geometry={zoneEdges} userData={{ noShadow: true }}>
            <meshBasicMaterial color="#e0322a" transparent opacity={0.75} />
          </mesh>
          <mesh
            position={[219.6, 196, -82]}
            rotation={[0, Math.PI / 2, 0]}
            renderOrder={8}
            userData={{ noShadow: true }}
          >
            <planeGeometry args={[46, 46]} />
            <meshBasicMaterial map={sign} transparent toneMapped={false} depthWrite={false} />
          </mesh>
        </>
      )}
    </group>
  );
}

/** Line filter board with the fuse, under the cover. */
function FuseBoard({ blown }: { blown: boolean }) {
  const y = 244;
  const board = useDisposable(
    () =>
      mergeAll([
        boxBetween([112, y - 1.6, 62], [214, y, 128]),
        boxBetween([116, 226, 66], [120, y - 1.6, 70]),
        boxBetween([206, 226, 66], [210, y - 1.6, 70]),
      ]),
    [],
  );
  const parts = useDisposable(
    () =>
      mergeAll([
        roundedBox(26, 15, 11, 1.2).translate(136, y, 74),
        new TorusGeometry(9, 4.4, 14, 28).rotateX(Math.PI / 2).translate(172, y + 5, 78),
        roundedBox(12, 14, 9, 1.2).translate(200, y, 74),
      ]),
    [],
  );
  const metal = useDisposable(
    () =>
      mergeAll([
        ...[-1, 1].flatMap((s) => [
          new CylinderGeometry(3.6, 3.6, 7, 24)
            .rotateZ(Math.PI / 2)
            .translate(165 + s * 14, y + 7, 112),
          boxBetween([165 + s * 14 - 3, y, 107.4], [165 + s * 14 + 3, y + 9, 108.2]),
          boxBetween([165 + s * 14 - 3, y, 115.8], [165 + s * 14 + 3, y + 9, 116.6]),
          boxBetween([165 + s * 14 - 3, y, 107.4], [165 + s * 14 + 3, y + 1, 116.6]),
        ]),
        ...(blown
          ? [
              tube(
                smoothPath([
                  [152, y + 7, 112],
                  [158, y + 6.4, 112],
                  [160.5, y + 5, 112],
                ]),
                0.35,
                {
                  radial: 6,
                },
              ),
              tube(
                smoothPath([
                  [178, y + 7, 112],
                  [173, y + 6.6, 112],
                  [170, y + 5.2, 112],
                ]),
                0.35,
                {
                  radial: 6,
                },
              ),
            ]
          : [rod([152, y + 7, 112], [178, y + 7, 112], 0.35, 6)]),
      ]),
    [blown],
  );
  return (
    <group>
      <mesh geometry={board}>
        <Material preset="solderMask" />
      </mesh>
      <mesh geometry={parts}>
        <Material preset="absYellow" color="#d9a52a" />
      </mesh>
      <mesh geometry={metal}>
        <Material preset="nickel" />
      </mesh>
      <mesh
        position={[165, y + 7, 112]}
        rotation={[0, 0, Math.PI / 2]}
        userData={{ noShadow: true }}
      >
        <cylinderGeometry args={[3.2, 3.2, 24, 24]} />
        <Material
          color={blown ? '#2a211b' : '#dbeef2'}
          roughness={0.08}
          transparent
          opacity={blown ? 0.8 : 0.32}
        />
      </mesh>
      <Anchor name="fusivel" position={[165, y + 11, 112]} />
    </group>
  );
}

function CoolingFan({ spinning }: { spinning: boolean }) {
  const ref = useRef<Group>(null);
  const reduced = useReducedMotion();
  useFrame((_, dt) => {
    if (spinning && ref.current)
      ref.current.rotation.z += Math.min(dt, 0.05) * TAU * (reduced ? 0.15 : 2.3);
  });
  const frame = useDisposable(() => {
    const s = roundedRectShape(112, 98, 8);
    s.holes.push(circle(new Path(), 46, 0, 0, 48));
    return mergeAll([
      extrudeAlongZ(s, 16, 1.2),
      ...[0, 1, 2].map((i) => {
        const a = (i / 3) * TAU + 0.5;
        return rod([0, 0, -6], [48 * Math.cos(a), 48 * Math.sin(a), -6], 2.2, 8);
      }),
    ]);
  }, []);
  const blades = useDisposable(
    () =>
      mergeAll([
        new CylinderGeometry(11, 11, 13, 28).rotateX(Math.PI / 2),
        ...Array.from({ length: 5 }, (_, i) =>
          roundedBox(30, 1.4, 25, 6, 0.4)
            .rotateX(0.62)
            .translate(26, 0, 0)
            .rotateZ((i / 5) * TAU),
        ),
      ]),
    [],
  );
  const motor = useDisposable(
    () => mergeAll([roundedBox(34, 34, 14, 3, 1).translate(0, -17, 14)]),
    [],
  );
  return (
    <group position={[162, 186, -164]}>
      <mesh geometry={frame}>
        <Material preset="absBlack" color="#2b2e32" />
      </mesh>
      <group ref={ref}>
        <mesh geometry={blades}>
          <Material preset="absWhite" color="#c9d2d6" side={DoubleSide} />
        </mesh>
      </group>
      <mesh geometry={motor}>
        <Material preset="siliconSteel" />
      </mesh>
    </group>
  );
}
