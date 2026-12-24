/* eslint-disable react-hooks/immutability, react-hooks/refs -- React Three Fiber mutates three.js objects every frame; these React Compiler rules do not apply here (the compiler is not used). */
/**
 * Building blocks of the whole-scene parts (`scene-*.tsx`): finishes painted
 * in a canvas (planks, plaster, concrete, brick, tiles…), boxes whose texture
 * keeps its real size, an open room, lamps that light the scene, sun with
 * projected shadows, a walking person and clickable points.
 *
 * Millimetres, like the rest of the kit. A scene tells the page what was
 * clicked with a `kit3d:toque` event that bubbles from the canvas, so part
 * props stay serializable; the page always offers the same choice in HTML.
 */
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import {
  BoxGeometry,
  CanvasTexture,
  Mesh,
  Object3D,
  PCFShadowMap,
  RepeatWrapping,
  SRGBColorSpace,
  LinearSRGBColorSpace,
  type BufferGeometry,
  type DirectionalLight,
  type Group,
  type MeshPhysicalMaterial,
  type SpotLight,
} from 'three';
import { damp } from '../core/motion';
import { useNextFrame } from '../core/pace';
import { useQuality } from '../core/quality';
import { emission, GlowSprite } from '../fx/glow';
import { Material, type MaterialProps } from '../materials/Material';
import { useDisposable } from '../shapes/Wire';
import type { Vec3 } from '../types';
import { roundedBoxGeometry, seeded } from './_passive-common';

// ---------------------------------------------------------------------------
// Finishes
// ---------------------------------------------------------------------------

export type Finish =
  | 'tacos'
  | 'madeira'
  | 'reboco'
  | 'concreto'
  | 'asfalto'
  | 'tijolo'
  | 'azulejo'
  | 'porcelanato'
  | 'grama'
  | 'tecido';

interface FinishSpec {
  /** Real size of one repeat of the texture (mm). */
  tile: number;
  roughness: number;
  bump: number;
  draw: (c: Ctx, b: Ctx, n: number, rnd: () => number) => void;
}
type Ctx = CanvasRenderingContext2D;

const SIZE = 512;
const gray = (v: number) => `rgb(${v},${v},${v})`;

/** Fine grain over what is already painted, tileable because it has no features. */
function grain(c: Ctx, n: number, rnd: () => number, amount: number) {
  const image = c.getImageData(0, 0, n, n);
  for (let i = 0; i < image.data.length; i += 4) {
    const d = (rnd() - 0.5) * amount;
    for (let k = 0; k < 3; k++) image.data[i + k] = image.data[i + k]! + d;
  }
  c.putImageData(image, 0, 0);
}

/** Soft blotches that wrap around the edges. */
function blotches(c: Ctx, n: number, rnd: () => number, count: number, r: number, color: string) {
  for (let i = 0; i < count; i++) {
    const x = rnd() * n;
    const y = rnd() * n;
    const s = r * (0.5 + rnd());
    for (const dx of [-n, 0, n])
      for (const dy of [-n, 0, n]) {
        if (x + dx < -s || x + dx > n + s || y + dy < -s || y + dy > n + s) continue;
        const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, s);
        g.addColorStop(0, color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g;
        c.fillRect(x + dx - s, y + dy - s, 2 * s, 2 * s);
      }
  }
}

function planks(rows: number, base: [number, number, number][], cut: boolean) {
  return (c: Ctx, b: Ctx, n: number, rnd: () => number) => {
    const h = n / rows;
    b.fillStyle = gray(200);
    b.fillRect(0, 0, n, n);
    for (let r = 0; r < rows; r++) {
      const joint = cut ? Math.floor(rnd() * n) : -1;
      for (const part of cut ? [0, 1] : [0]) {
        const tone = base[Math.floor(rnd() * base.length)]!;
        const k = 0.88 + rnd() * 0.24;
        c.save();
        c.beginPath();
        if (!cut) c.rect(0, r * h, n, h);
        else if (part === 0) c.rect(0, r * h, joint, h);
        else c.rect(joint, r * h, n - joint, h);
        c.clip();
        c.fillStyle = `rgb(${tone.map((v) => Math.round(v * k)).join(',')})`;
        c.fillRect(0, r * h, n, h);
        // Grain: long, slightly wavy lines with a whole number of periods.
        for (let i = 0; i < 26; i++) {
          const y = r * h + rnd() * h;
          const a = 1 + rnd() * 2.4;
          const f = 1 + Math.floor(rnd() * 2);
          const ph = rnd() * 6.28;
          c.strokeStyle = `rgba(${rnd() > 0.35 ? '40,20,8' : '255,226,180'},${0.05 + rnd() * 0.13})`;
          c.lineWidth = 0.5 + rnd() * 1.3;
          c.beginPath();
          for (let x = 0; x <= n; x += 16)
            c.lineTo(x, y + Math.sin((x / n) * Math.PI * 2 * f + ph) * a);
          c.stroke();
        }
        c.restore();
      }
      c.fillStyle = 'rgba(25,12,5,0.6)';
      c.fillRect(0, r * h - 0.8, n, 1.6);
      b.fillStyle = gray(60);
      b.fillRect(0, r * h - 1, n, 2);
      if (cut) {
        c.fillRect(joint - 0.8, r * h, 1.6, h);
        b.fillRect(joint - 1, r * h, 2, h);
      }
    }
  };
}

function tiles(across: number, down: number, body: string, joint: string, gap: number, offset = 0) {
  return (c: Ctx, b: Ctx, n: number, rnd: () => number) => {
    c.fillStyle = joint;
    c.fillRect(0, 0, n, n);
    b.fillStyle = gray(70);
    b.fillRect(0, 0, n, n);
    const w = n / across;
    const h = n / down;
    for (let r = 0; r < down; r++)
      for (let i = -1; i <= across; i++) {
        const x = i * w + (r % 2) * offset * w;
        c.fillStyle = body;
        c.fillRect(x + gap / 2, r * h + gap / 2, w - gap, h - gap);
        c.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},${rnd() * 0.12})`;
        // The two halves of a tile cut by the edge must match.
        if (offset === 0 || (i >= 0 && i < across - 1))
          c.fillRect(x + gap / 2, r * h + gap / 2, w - gap, h - gap);
        b.fillStyle = gray(205);
        b.fillRect(x + gap / 2, r * h + gap / 2, w - gap, h - gap);
      }
  };
}

function mineral(base: string, spots: string, count: number, r: number, amount: number) {
  return (c: Ctx, b: Ctx, n: number, rnd: () => number) => {
    c.fillStyle = base;
    c.fillRect(0, 0, n, n);
    blotches(c, n, rnd, count, r, spots);
    blotches(c, n, rnd, count, r * 0.7, 'rgba(255,255,255,0.03)');
    grain(c, n, rnd, amount);
    b.fillStyle = gray(150);
    b.fillRect(0, 0, n, n);
    blotches(b, n, rnd, 160, 14, 'rgba(255,255,255,0.12)');
    blotches(b, n, rnd, 160, 10, 'rgba(0,0,0,0.14)');
    grain(b, n, rnd, amount * 2.4);
  };
}

const FINISHES: Record<Finish, FinishSpec> = {
  tacos: {
    tile: 900,
    roughness: 0.42,
    bump: 1.2,
    draw: planks(
      8,
      [
        [168, 112, 66],
        [150, 97, 55],
        [181, 126, 78],
        [139, 88, 50],
      ],
      true,
    ),
  },
  madeira: {
    tile: 420,
    roughness: 0.5,
    bump: 0.6,
    draw: planks(1, [[186, 152, 116]], false),
  },
  reboco: {
    tile: 1100,
    roughness: 0.92,
    bump: 2,
    draw: mineral('#efebe3', 'rgba(120,105,85,0.018)', 20, 130, 7),
  },
  concreto: {
    tile: 1500,
    roughness: 0.94,
    bump: 3,
    draw: mineral('#a7a49e', 'rgba(60,55,48,0.07)', 34, 90, 22),
  },
  asfalto: {
    tile: 700,
    roughness: 0.97,
    bump: 5,
    draw: mineral('#55565a', 'rgba(15,15,18,0.2)', 26, 80, 62),
  },
  tijolo: {
    tile: 800,
    roughness: 0.9,
    bump: 8,
    draw: (c, b, n, rnd) => {
      tiles(4, 10, '#a4573b', '#b9ab98', 7, 0.5)(c, b, n, rnd);
      blotches(c, n, rnd, 60, 40, 'rgba(50,18,8,0.14)');
      grain(c, n, rnd, 26);
    },
  },
  azulejo: {
    tile: 600,
    roughness: 0.14,
    bump: 2,
    draw: tiles(4, 8, '#eef0ee', '#c3c5c4', 4, 0.5),
  },
  porcelanato: {
    tile: 1200,
    roughness: 0.24,
    bump: 0.8,
    draw: (c, b, n, rnd) => {
      tiles(2, 2, '#cfcac1', '#a29d94', 3)(c, b, n, rnd);
      blotches(c, n, rnd, 24, 80, 'rgba(110,98,82,0.08)');
      grain(c, n, rnd, 6);
    },
  },
  grama: {
    tile: 900,
    roughness: 1,
    bump: 12,
    draw: (c, b, n, rnd) => {
      c.fillStyle = '#4d6d2c';
      c.fillRect(0, 0, n, n);
      b.fillStyle = gray(90);
      b.fillRect(0, 0, n, n);
      for (let i = 0; i < 9000; i++) {
        const x = rnd() * n;
        const y = rnd() * n;
        const a = rnd() * 6.28;
        const l = 4 + rnd() * 8;
        const v = rnd();
        c.strokeStyle = `rgba(${60 + v * 70},${95 + v * 70},${30 + v * 30},0.6)`;
        b.strokeStyle = `rgba(255,255,255,${0.1 + v * 0.3})`;
        for (const k of [c, b]) {
          k.beginPath();
          k.moveTo(x, y);
          k.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
          k.stroke();
        }
      }
    },
  },
  tecido: {
    tile: 60,
    roughness: 0.96,
    bump: 0.8,
    draw: (c, b, n, rnd) => {
      c.fillStyle = '#f0f0f0';
      c.fillRect(0, 0, n, n);
      b.fillStyle = gray(120);
      b.fillRect(0, 0, n, n);
      const s = n / 32;
      for (let y = 0; y < 32; y++)
        for (let x = 0; x < 32; x++) {
          const up = (x + y) % 2;
          c.fillStyle = up ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.2)';
          c.fillRect(x * s, y * s, s - 1, s - 1);
          b.fillStyle = gray(up ? 190 : 110);
          b.fillRect(x * s, y * s, s - 1, s - 1);
        }
      grain(c, n, rnd, 26);
    },
  },
};

const finishCache = new Map<Finish, { map: CanvasTexture; bumpMap: CanvasTexture }>();

/** Colour and relief maps of a finish, painted once per page. */
function finishMaps(kind: Finish) {
  const cached = finishCache.get(kind);
  if (cached) return cached;
  const make = () => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    return canvas.getContext('2d', { willReadFrequently: true })!;
  };
  const c = make();
  const b = make();
  FINISHES[kind].draw(c, b, SIZE, seeded(kind.length * 97 + kind.charCodeAt(0)));
  const texture = (ctx: Ctx, color: boolean) => {
    const t = new CanvasTexture(ctx.canvas);
    t.colorSpace = color ? SRGBColorSpace : LinearSRGBColorSpace;
    t.wrapS = t.wrapT = RepeatWrapping;
    t.anisotropy = 8;
    return t;
  };
  const maps = { map: texture(c, true), bumpMap: texture(b, false) };
  finishCache.set(kind, maps);
  return maps;
}

/** Material of a finish; `color` tints it (paint on plaster, stained wood). */
export function FinishMaterial({
  finish,
  ...rest
}: { finish: Finish } & Omit<MaterialProps, 'preset'>) {
  const spec = FINISHES[finish];
  const maps = finishMaps(finish);
  return (
    <Material
      color="#ffffff"
      roughness={spec.roughness}
      map={maps.map}
      bumpMap={maps.bumpMap}
      bumpScale={spec.bump}
      {...rest}
    />
  );
}

/** Rewrites box UVs so one texture repeat covers `tile` mm on every face. */
export function realUv(g: BufferGeometry, size: Vec3, tile: number, turn = false): BufferGeometry {
  const uv = g.attributes.uv!;
  const normal = g.attributes.normal!;
  const pos = g.attributes.position!;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(normal.getX(i));
    const ny = Math.abs(normal.getY(i));
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    let u = nx > 0.5 ? z : x;
    let v = ny > 0.5 ? z : y;
    if (turn) [u, v] = [v, u];
    uv.setXY(i, (u + size[0]) / tile, (v + size[1]) / tile);
  }
  return g;
}

export interface SlabProps extends Omit<MaterialProps, 'preset'> {
  size: Vec3;
  position?: Vec3;
  rotation?: Vec3;
  finish?: Finish;
  /** Turns the grain by 90°. */
  turn?: boolean;
  /** Rounded edges (mm), for furniture. */
  radius?: number;
}

/** A box with a finish at its real scale: floors, walls, table tops, kerbs. */
export function Slab({
  size,
  position,
  rotation,
  finish,
  turn = false,
  radius = 0,
  ...material
}: SlabProps) {
  const tile = finish ? FINISHES[finish].tile : 1000;
  const geometry = useDisposable(() => {
    const g =
      radius > 0
        ? roundedBoxGeometry(size[0], size[1], size[2], radius, 3)
        : new BoxGeometry(...size);
    return realUv(g, size, tile, turn);
  }, [size, tile, turn, radius]);
  return (
    <mesh geometry={geometry} position={position} rotation={rotation}>
      {finish ? <FinishMaterial finish={finish} {...material} /> : <Material {...material} />}
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// Room
// ---------------------------------------------------------------------------

export interface RoomProps {
  /** Inside size: width (x), height (y), depth (z). */
  size: Vec3;
  floor?: Finish;
  floorColor?: string;
  wall?: Finish;
  wallColor?: string;
  /** Colour of the left wall, when it differs. */
  sideColor?: string;
  /** Leave the left wall out. */
  side?: boolean;
  children?: ReactNode;
}

/** Open room: floor, back wall and left wall with skirting; the front and right are open. */
export function Room({
  size: [w, h, d],
  floor = 'tacos',
  floorColor,
  wall = 'reboco',
  wallColor = '#f1ece2',
  sideColor,
  side = true,
  children,
}: RoomProps) {
  const t = 90;
  return (
    <group>
      <Slab
        size={[w + (side ? t : 0), 60, d + t]}
        position={[side ? -t / 2 : 0, -30, -t / 2]}
        finish={floor}
        color={floorColor}
      />
      <Slab
        size={[w + (side ? t : 0), h, t]}
        position={[side ? -t / 2 : 0, h / 2, -d / 2 - t / 2]}
        finish={wall}
        color={wallColor}
      />
      {side && (
        <Slab
          size={[t, h, d]}
          position={[-w / 2 - t / 2, h / 2, 0]}
          finish={wall}
          color={sideColor ?? wallColor}
        />
      )}
      <Slab size={[w, 80, 14]} position={[0, 40, -d / 2 + 7]} radius={3} color="#f4f2ec" />
      {side && (
        <Slab size={[14, 80, d - 14]} position={[-w / 2 + 7, 40, 7]} radius={3} color="#f4f2ec" />
      )}
      {children}
    </group>
  );
}

/** Aluminium window on a wall facing +z, with the sky of the hour behind the glass. */
export function Window({
  position,
  size: [w, h],
  day,
}: {
  position: Vec3;
  size: [number, number];
  /** 0 night to 1 full day. */
  day: number;
}) {
  const sky = skyColor(day);
  return (
    <group position={position}>
      <mesh position={[0, 0, 2]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial color={sky} toneMapped={false} />
      </mesh>
      {[-1, 0, 1].map((s) => (
        <Slab
          key={`v${s}`}
          size={[s === 0 ? 34 : 46, h + 46, s === 0 ? 30 : 44]}
          position={[(s * w) / 2, 0, 15]}
          radius={4}
          color="#e8e9ea"
          roughness={0.35}
          metalness={0.3}
        />
      ))}
      {[-1, 1].map((s) => (
        <Slab
          key={`h${s}`}
          size={[w + 46, 46, 44]}
          position={[0, (s * h) / 2, 15]}
          radius={4}
          color="#e8e9ea"
          roughness={0.35}
          metalness={0.3}
        />
      ))}
      <Slab
        size={[w + 140, 30, 130]}
        position={[0, -h / 2 - 38, 50]}
        radius={5}
        finish="porcelanato"
      />
    </group>
  );
}

const mix = (a: number, b: number, t: number) => Math.round(a + (b - a) * t);

/** Sky colour between night (0) and noon (1). */
export function skyColor(day: number): string {
  const t = Math.min(1, Math.max(0, day)) ** 0.7;
  return `rgb(${mix(10, 176, t)},${mix(15, 208, t)},${mix(30, 236, t)})`;
}

// ---------------------------------------------------------------------------
// Light
// ---------------------------------------------------------------------------

/** Turns shadow maps on for this canvas and marks every solid mesh below it. */
export function Shadowed({ children }: { children: ReactNode }) {
  const ref = useRef<Group>(null);
  const gl = useThree((s) => s.gl);
  const low = useQuality((s) => s.level === 'baixa');
  useLayoutEffect(() => {
    gl.shadowMap.enabled = !low;
    gl.shadowMap.type = PCFShadowMap;
  }, [gl, low]);
  useLayoutEffect(() => {
    ref.current?.traverse((o) => {
      if (!(o instanceof Mesh) || o.userData.shadowSet || o.userData.noShadow) return;
      const m = (Array.isArray(o.material) ? o.material[0] : o.material) as
        MeshPhysicalMaterial | undefined;
      const solid = !!m && !m.transparent && !(m.transmission > 0) && 'roughness' in m;
      o.castShadow = solid;
      o.receiveShadow = solid;
      o.userData.shadowSet = true;
    });
  });
  return <group ref={ref}>{children}</group>;
}

/** Sunlight (or moonlight) with a projected shadow over an area of `radius` mm. */
export function Sun({
  from,
  target = [0, 0, 0],
  radius,
  intensity,
  color = '#fff1dc',
}: {
  from: Vec3;
  target?: Vec3;
  radius: number;
  intensity: number;
  color?: string;
}) {
  const light = useRef<DirectionalLight>(null);
  const goal = useMemo(() => new Object3D(), []);
  useLayoutEffect(() => {
    const l = light.current;
    if (!l) return;
    goal.position.set(...target);
    goal.updateMatrixWorld();
    l.target = goal;
    const c = l.shadow.camera;
    c.left = c.bottom = -radius;
    c.right = c.top = radius;
    c.near = radius * 0.05;
    c.far = Math.hypot(from[0] - target[0], from[1] - target[1], from[2] - target[2]) + radius * 2;
    c.updateProjectionMatrix();
    l.shadow.needsUpdate = true;
  });
  return (
    <directionalLight
      ref={light}
      position={from}
      intensity={intensity}
      color={color}
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-bias={-0.0004}
      shadow-normalBias={radius / 260}
      shadow-radius={4}
    />
  );
}

/** Units: at `reach` mm from the lamp the scene gets a light of about `level`. */
const candela = (level: number, reach: number) => level * reach * reach;

export interface LampLightProps {
  position: Vec3;
  /** 0 to 1; changes fade like a real lamp. */
  brightness: number;
  color?: string;
  /** Distance at which the light is comfortable (mm). */
  reach?: number;
  level?: number;
  /** Diameter of the halo (mm), 0 for none. */
  halo?: number;
  /** Aim down with a projected shadow, besides the light all around. */
  down?: boolean;
}

/** The light a lamp throws on the scene: all around, plus a shadowed cone. */
export function LampLight({
  position,
  brightness,
  color = '#ffdfae',
  reach = 1800,
  level = 2.2,
  halo = 0,
  down = true,
}: LampLightProps) {
  const spot = useRef<SpotLight>(null);
  const goal = useMemo(() => new Object3D(), []);
  useLayoutEffect(() => {
    goal.position.set(position[0], position[1] - 1000, position[2]);
    goal.updateMatrixWorld();
    if (spot.current) spot.current.target = goal;
  });
  const total = candela(level, reach) * brightness;
  return (
    <>
      <pointLight position={position} intensity={total * (down ? 0.45 : 1)} color={color} />
      {down && (
        <spotLight
          ref={spot}
          position={position}
          intensity={total * 0.8}
          color={color}
          angle={1.25}
          penumbra={0.7}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-near={120}
          shadow-camera-far={reach * 4}
          shadow-bias={-0.0006}
          shadow-normalBias={8}
          shadow-radius={5}
        />
      )}
      {halo > 0 && (
        <GlowSprite
          color={color}
          intensity={brightness * 0.55}
          size={halo}
          position={position}
          always
        />
      )}
    </>
  );
}

/** Small round indicator LED on an enclosure. */
export function PilotLed({
  position,
  on,
  color,
  size = 5,
}: {
  position: Vec3;
  on: boolean;
  color: string;
  size?: number;
}) {
  return (
    <group position={position}>
      <mesh>
        <sphereGeometry args={[size / 2, 16, 12]} />
        <Material
          preset="polycarbonate"
          transmission={0}
          color={color}
          {...emission(color, on ? 1 : 0, 6)}
        />
      </mesh>
      <GlowSprite color={color} intensity={on ? 0.8 : 0} size={size * 7} always />
    </group>
  );
}

// ---------------------------------------------------------------------------
// Person
// ---------------------------------------------------------------------------

export interface PersonProps {
  position?: Vec3;
  /** Facing direction around Y (radians); 0 looks to +z. */
  heading?: number;
  /** Distance walked (mm): drives the legs, so feet do not slide. */
  walked?: number;
  /** 0 standing still, 1 walking. */
  stride?: number;
  /** Right arm raised (0 to 1), to press something. */
  reach?: number;
  shirt?: string;
  trousers?: string;
  skin?: string;
  /** What the raised hand holds (origin at the palm, −Y along the fingers). */
  holding?: ReactNode;
}

const LEG = 820;
const STEP = 700;

function Limb({
  r0,
  r1,
  length,
  color,
  roughness = 0.92,
}: {
  r0: number;
  r1: number;
  length: number;
  color: string;
  roughness?: number;
}) {
  return (
    <group>
      <mesh position={[0, -length / 2, 0]}>
        <cylinderGeometry args={[r0, r1, length, 24]} />
        <Material color={color} roughness={roughness} />
      </mesh>
      {[
        [0, r0],
        [-length, r1],
      ].map(([y, r]) => (
        <mesh key={y} position={[0, y!, 0]}>
          <sphereGeometry args={[r!, 24, 16]} />
          <Material color={color} roughness={roughness} />
        </mesh>
      ))}
    </group>
  );
}

/** A 1,70 m adult in simple clothes, walking in step with the distance covered. */
export function Person({
  position = [0, 0, 0],
  heading = 0,
  walked = 0,
  stride = 0,
  reach = 0,
  shirt = '#3f6f9f',
  trousers = '#2c3442',
  skin = '#b9805c',
  holding,
}: PersonProps) {
  const refs = useRef<Record<string, Group | null>>({});
  const state = useRef({ stride, reach });
  const set = (k: string) => (g: Group | null) => {
    refs.current[k] = g;
  };
  const nextFrame = useNextFrame();
  useFrame((_, dt) => {
    const s = state.current;
    const step = Math.min(dt, 0.1);
    s.stride = damp(s.stride, stride, 8, step);
    s.reach = damp(s.reach, reach, 7, step);
    const phase = (walked / STEP) * Math.PI;
    const r = refs.current;
    for (const side of [-1, 1]) {
      const a = Math.sin(phase + (side > 0 ? Math.PI : 0));
      const back = Math.cos(phase + (side > 0 ? Math.PI : 0));
      const leg = r[`leg${side}`];
      const knee = r[`knee${side}`];
      const arm = r[`arm${side}`];
      const elbow = r[`elbow${side}`];
      if (leg) leg.rotation.x = -a * 0.42 * s.stride;
      if (knee) knee.rotation.x = Math.max(0, back) * 0.75 * s.stride + 0.04;
      const lift = side < 0 ? s.reach : 0;
      if (arm) arm.rotation.x = a * 0.4 * s.stride * (1 - lift) - 1.25 * lift;
      if (elbow) elbow.rotation.x = -0.22 - 0.25 * s.stride * (1 - lift) - 0.15 * lift;
    }
    if (Math.abs(s.stride - stride) + Math.abs(s.reach - reach) > 0.005) nextFrame();
  });
  return (
    <group position={position} rotation={[0, heading, 0]}>
      <group position={[0, LEG + 60, 0]}>
        {[-1, 1].map((side) => (
          <group key={side}>
            <group ref={set(`leg${side}`)} position={[side * 82, 0, 0]}>
              <Limb r0={82} r1={56} length={410} color={trousers} />
              <group ref={set(`knee${side}`)} position={[0, -410, 0]}>
                <Limb r0={56} r1={44} length={390} color={trousers} />
                <mesh position={[0, -430, 45]} scale={[0.42, 0.34, 1]}>
                  <sphereGeometry args={[125, 24, 16]} />
                  <Material color="#e9e7e2" roughness={0.6} />
                </mesh>
              </group>
            </group>
            <group
              ref={set(`arm${side}`)}
              position={[side * 205, 520, 0]}
              rotation={[0, 0, side * 0.09]}
            >
              <Limb r0={56} r1={42} length={270} color={shirt} />
              <group ref={set(`elbow${side}`)} position={[0, -270, 0]}>
                <Limb r0={39} r1={27} length={240} color={skin} roughness={0.55} />
                <mesh position={[0, -290, 6]} scale={[0.55, 1, 0.8]}>
                  <sphereGeometry args={[52, 20, 14]} />
                  <Material color={skin} roughness={0.55} />
                </mesh>
                {side < 0 && holding && <group position={[0, -300, 34]}>{holding}</group>}
              </group>
            </group>
          </group>
        ))}
        {/* Torso: hips, waist, chest and shoulders as one turned body, flattened. */}
        <mesh scale={[1, 1, 0.6]}>
          <latheGeometry args={[TORSO, 40]} />
          <Material color={shirt} roughness={0.92} />
        </mesh>
        <mesh position={[0, 0, 0]} scale={[1, 0.62, 0.66]}>
          <sphereGeometry args={[164, 32, 20]} />
          <Material color={trousers} roughness={0.92} />
        </mesh>
        <mesh position={[0, 610, 0]}>
          <cylinderGeometry args={[50, 58, 110, 24]} />
          <Material color={skin} roughness={0.55} />
        </mesh>
        <mesh position={[0, 735, 12]} scale={[0.76, 1.06, 0.92]}>
          <sphereGeometry args={[112, 36, 28]} />
          <Material color={skin} roughness={0.52} />
        </mesh>
        <mesh position={[0, 762, -8]} scale={[0.84, 1, 0.95]} rotation={[-0.35, 0, 0]}>
          <sphereGeometry args={[114, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
          <Material color="#2a1c14" roughness={0.75} />
        </mesh>
      </group>
    </group>
  );
}

const TORSO = (
  [
    [158, -20],
    [160, 40],
    [146, 160],
    [158, 300],
    [186, 420],
    [198, 500],
    [176, 556],
    [96, 592],
    [50, 604],
  ] as [number, number][]
).map(([x, y]) => ({ x, y })) as never;

// ---------------------------------------------------------------------------
// Clicking
// ---------------------------------------------------------------------------

export const TOUCH_EVENT = 'kit3d:toque';

/** Group that reports a click to the page as `kit3d:toque` with its `id`. */
export function Pickable({
  id,
  hit,
  children,
}: {
  id: string;
  /** Invisible box that makes a small thing easy to click: centre and size. */
  hit?: { at: Vec3; size: Vec3 };
  children?: ReactNode;
}) {
  const canvas = useThree((s) => s.gl.domElement);
  useEffect(
    () => () => {
      canvas.style.cursor = '';
    },
    [canvas],
  );
  return (
    <group
      onClick={(e: ThreeEvent<MouseEvent>) => {
        // Dragging to turn the scene is not a click on a point.
        if (e.delta > 6) return;
        e.stopPropagation();
        canvas.dispatchEvent(new CustomEvent(TOUCH_EVENT, { bubbles: true, detail: id }));
      }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        canvas.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        canvas.style.cursor = '';
      }}
    >
      {children}
      {hit && (
        <mesh position={hit.at} userData={{ noShadow: true }}>
          <boxGeometry args={hit.size} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

/** Smoothly follows a number and hands it to `apply` every frame it moves. */
export function useGlide(target: number, apply: (v: number) => void, lambda = 7) {
  const value = useRef(target);
  const fn = useRef(apply);
  fn.current = apply;
  useLayoutEffect(() => fn.current(value.current));
  const invalidate = useThree((s) => s.invalidate);
  const nextFrame = useNextFrame();
  useEffect(() => invalidate(), [target, invalidate]);
  useFrame((_, dt) => {
    if (value.current === target) return;
    const next = damp(value.current, target, lambda, Math.min(dt, 0.1));
    value.current = Math.abs(next - target) < 1e-4 * Math.max(1, Math.abs(target)) ? target : next;
    fn.current(value.current);
    nextFrame();
  });
}
