/* eslint-disable react-hooks/immutability -- React Three Fiber mutates three.js objects every frame; this React Compiler rule does not apply here (the compiler is not used). */
/**
 * Helpers shared by the room and bench scenes of modules 6 to 11 (hallway,
 * stairs, shower, roof…): scene lighting that dims for the night, tiled and
 * plastered surfaces drawn in a canvas, an articulated person, a solid
 * arrow, a small power supply with a display and printed tags. Private to
 * `parts/` (the leading `_` keeps it out of the part registry).
 */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Quaternion, Vector3, type DirectionalLight, type Group, type Texture } from 'three';
import { damp, transitionStep } from '../core/motion';
import { Material } from '../materials/Material';
import {
  FONT_MONO,
  FONT_SANS,
  fitText,
  getNoiseTexture,
  useCanvasTexture,
} from '../materials/textures';
import { useDisposable } from '../shapes/Wire';
import type { Vec3 } from '../types';
import { useSmooth } from './_em-kit';
import { roundedBoxGeometry } from './_passive-common';

/**
 * Dims (or brightens) the stage's own light, 1 = the studio's normal level.
 * Rooms use it to turn day into night; the previous level comes back when the
 * scene goes away.
 */
export function AmbientLevel({ level }: { level: number }) {
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  const base = useRef<{ environment: number; lights: [DirectionalLight, number][] } | null>(null);
  const now = useRef<number | null>(null);
  const moving = useRef(false);

  useEffect(() => invalidate(), [level, invalidate]);
  useEffect(
    () => () => {
      if (!base.current) return;
      scene.environmentIntensity = base.current.environment;
      for (const [light, value] of base.current.lights) light.intensity = value;
      base.current = null;
    },
    [scene],
  );

  useFrame((_, dt) => {
    if (!base.current) {
      const lights: [DirectionalLight, number][] = [];
      for (const child of scene.children) {
        const light = child as DirectionalLight;
        if (light.isDirectionalLight) lights.push([light, light.intensity]);
      }
      base.current = { environment: scene.environmentIntensity, lights };
    }
    const step = transitionStep(moving.current, dt);
    let v = now.current === null ? level : damp(now.current, level, 6, step);
    if (Math.abs(v - level) < 0.002) v = level;
    now.current = v;
    moving.current = v !== level;
    scene.environmentIntensity = base.current.environment * v;
    for (const [light, value] of base.current.lights) light.intensity = value * v;
    if (moving.current) invalidate();
  });
  return null;
}

/** Glazed ceramic tiles with grout lines, one canvas tile = `n` × `n` pieces. */
export function useTileTexture(
  color: string,
  grout: string,
  { n = 4, variation = 0.05, gap = 0.02 }: { n?: number; variation?: number; gap?: number } = {},
): Texture {
  return useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = grout;
      ctx.fillRect(0, 0, w, h);
      const s = w / n;
      const g = Math.max(1, s * gap);
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const k = (((i * 7 + j * 13) % 5) / 4 - 0.5) * 2 * variation;
          ctx.fillStyle = color;
          ctx.fillRect(i * s + g, j * s + g, s - 2 * g, s - 2 * g);
          ctx.fillStyle = k > 0 ? `rgba(255,255,255,${k})` : `rgba(0,0,0,${-k})`;
          ctx.fillRect(i * s + g, j * s + g, s - 2 * g, s - 2 * g);
        }
      }
    },
    `tile|${color}|${grout}|${n}|${variation}|${gap}`,
    { width: 512, height: 512, repeat: true },
  );
}

/** Wooden floor boards along the U axis. */
export function useWoodTexture(base = '#a5744a'): Texture {
  return useCanvasTexture(
    (ctx, w, h) => {
      const rows = 6;
      let seed = 91;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
      };
      for (let r = 0; r < rows; r++) {
        const y = (r * h) / rows;
        ctx.fillStyle = base;
        ctx.fillRect(0, y, w, h / rows);
        ctx.fillStyle = `rgba(${rand() > 0.5 ? '255,225,180' : '40,18,4'},${0.04 + rand() * 0.12})`;
        ctx.fillRect(0, y, w, h / rows);
        // Grain: long, slightly wavy strokes.
        for (let k = 0; k < 26; k++) {
          const gy = y + rand() * (h / rows);
          ctx.strokeStyle = `rgba(50,24,8,${0.05 + rand() * 0.14})`;
          ctx.lineWidth = 0.6 + rand() * 1.4;
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.bezierCurveTo(w * 0.3, gy + rand() * 8 - 4, w * 0.7, gy + rand() * 8 - 4, w, gy);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(20,8,2,0.65)';
        ctx.fillRect(0, y, w, 2);
        ctx.fillRect(((r * 0.37) % 1) * w, y, 2, h / rows);
      }
    },
    `wood|${base}`,
    { width: 1024, height: 512, repeat: true },
  );
}

/** A box with rounded edges, for furniture, cases and mouldings. */
export function RoundedBox({
  size,
  radius = 2,
  position,
  rotation,
  children,
}: {
  size: Vec3;
  radius?: number;
  position?: Vec3;
  rotation?: Vec3;
  /** The material. */
  children: ReactNode;
}) {
  const geometry = useDisposable(
    () => roundedBoxGeometry(size[0], size[1], size[2], radius),
    [size, radius],
  );
  return (
    <mesh geometry={geometry} position={position} rotation={rotation} castShadow receiveShadow>
      {children}
    </mesh>
  );
}

const UP = new Vector3(0, 1, 0);

/** A solid arrow from the origin of the group along a vector (mm). Hidden when very short. */
export function Arrow({
  to,
  radius,
  color,
  glow = 0,
}: {
  to: Vec3;
  radius: number;
  color: string;
  glow?: number;
}) {
  const length = Math.hypot(...to);
  const quaternion = useMemo(() => {
    const q = new Quaternion();
    if (length > 1e-6) q.setFromUnitVectors(UP, new Vector3(...to).divideScalar(length));
    return q;
  }, [to, length]);
  if (length < radius * 0.8) return null;
  const head = Math.min(radius * 5, length * 0.6);
  const shaft = length - head;
  const k = head / (radius * 5);
  return (
    <group quaternion={quaternion}>
      <mesh position={[0, shaft / 2, 0]} scale={[k, shaft, k]}>
        <cylinderGeometry args={[radius, radius, 1, 20]} />
        <Material color={color} roughness={0.35} emissive={color} emissiveIntensity={glow} />
      </mesh>
      <mesh position={[0, shaft + head / 2, 0]} scale={[k, head, k]}>
        <coneGeometry args={[radius * 2.3, 1, 28]} />
        <Material color={color} roughness={0.35} emissive={color} emissiveIntensity={glow} />
      </mesh>
    </group>
  );
}

/** Text printed on a card or straight on a surface, facing +Z. */
export function Tag({
  text,
  width,
  height,
  position,
  rotation,
  color = '#1c1d20',
  background,
  mono = false,
}: {
  text: string;
  width: number;
  height: number;
  position?: Vec3;
  rotation?: Vec3;
  color?: string;
  /** Card colour; without it only the letters are drawn. */
  background?: string;
  mono?: boolean;
}) {
  const family = mono ? FONT_MONO : FONT_SANS;
  const px = 128;
  const map = useCanvasTexture(
    (ctx, w, h) => {
      if (background) {
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.fillStyle = color;
      fitText(ctx, text, w / 2, h / 2 + h * 0.04, w * 0.9, h * 0.78, { weight: 700, family });
    },
    `${text}|${color}|${background ?? ''}|${mono}`,
    {
      width: Math.min(1024, Math.round((px * width) / height)),
      height: px,
      fonts: [`700 40px ${family}`],
    },
  );
  return (
    <mesh position={position} rotation={rotation} renderOrder={2}>
      <planeGeometry args={[width, height]} />
      <Material
        color="#ffffff"
        map={map}
        transparent={!background}
        depthWrite={!!background}
        roughness={0.6}
        polygonOffset
        polygonOffsetFactor={-3}
        polygonOffsetUnits={-3}
      />
    </mesh>
  );
}

/** Lit display (LED or LCD digits) facing +Z. */
export function Display({
  text,
  width,
  height,
  position,
  rotation,
  color = '#ff4a35',
}: {
  text: string;
  width: number;
  height: number;
  position?: Vec3;
  rotation?: Vec3;
  color?: string;
}) {
  const map = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#0a0b0d';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = color;
      fitText(ctx, text, w / 2, h / 2 + h * 0.04, w * 0.9, h * 0.74, {
        weight: 700,
        family: FONT_MONO,
      });
    },
    `display|${text}|${color}`,
    {
      width: Math.min(1024, Math.round((128 * width) / height)),
      height: 128,
      fonts: [`700 40px ${FONT_MONO}`],
    },
  );
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[width, height]} />
      <Material
        color="#000000"
        roughness={0.25}
        emissive="#ffffff"
        emissiveMap={map}
        emissiveIntensity={1.1}
      />
    </mesh>
  );
}

/** Positions of the output posts of `<SmallSupply>`, in its own space. */
export const SUPPLY_POSTS = { pos: [12, 11, 27] as Vec3, neg: [-12, 11, 27] as Vec3 };

/** A palm-sized adjustable supply: display, knob and two posts on the front (+Z). */
export function SmallSupply({ text, position }: { text: string; position?: Vec3 }) {
  return (
    <group position={position}>
      <RoundedBox size={[52, 42, 44]} radius={3} position={[0, 21, 0]}>
        <Material preset="absDark" roughnessMap={getNoiseTexture()} />
      </RoundedBox>
      <RoundedBox size={[46, 36, 2]} radius={0.8} position={[0, 21, 22]}>
        <Material preset="absGray" color="#c9cdd2" roughness={0.45} />
      </RoundedBox>
      <Display text={text} width={34} height={12} position={[0, 31, 23.1]} />
      {(['neg', 'pos'] as const).map((k) => (
        <group key={k} position={[SUPPLY_POSTS[k][0], SUPPLY_POSTS[k][1], 23]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 3]}>
            <cylinderGeometry args={[4, 4.4, 6, 28]} />
            <Material preset={k === 'pos' ? 'absRed' : 'absBlack'} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 7]}>
            <cylinderGeometry args={[1.8, 1.8, 3, 20]} />
            <Material preset="gold" />
          </mesh>
          <Tag
            text={k === 'pos' ? '+' : '−'}
            width={6}
            height={6}
            position={[k === 'pos' ? 8 : -8, 0, 0.1]}
          />
        </group>
      ))}
    </group>
  );
}

export interface PersonProps {
  /** Walking: arms and legs swing. */
  walking?: boolean;
  /** Raises and shakes one arm. */
  waving?: boolean;
  /** Faces +X; −1 faces −X. */
  facing?: 1 | -1;
}

const SKIN = '#b98463';
const SHIRT = '#2f6f9f';
const TROUSERS = '#2b3140';

/** One arm or leg: two rounded segments with a joint between them, hanging from the origin. */
function Limb({
  upper,
  lower,
  radius,
  top,
  bottom,
  joint,
  end,
}: {
  upper: number;
  lower: number;
  radius: number;
  top: string;
  bottom: string;
  joint: React.RefObject<Group | null>;
  end: ReactNode;
}) {
  return (
    <>
      <mesh position={[0, -upper / 2, 0]} castShadow>
        <capsuleGeometry args={[radius, upper - radius, 8, 20]} />
        <Material color={top} roughness={0.85} />
      </mesh>
      <group ref={joint} position={[0, -upper, 0]}>
        <mesh position={[0, -lower / 2, 0]} castShadow>
          <capsuleGeometry args={[radius * 0.8, lower - radius, 8, 20]} />
          <Material color={bottom} roughness={0.8} />
        </mesh>
        <group position={[0, -lower, 0]}>{end}</group>
      </group>
    </>
  );
}

/**
 * An adult of 1,72 m with everyday clothes, standing on y = 0 and facing +X.
 * The walk swings hips, knees, shoulders and elbows in step.
 */
export function Person({ walking = false, waving = false, facing = 1 }: PersonProps) {
  const body = useRef<Group>(null);
  const hips = [useRef<Group>(null), useRef<Group>(null)];
  const knees = [useRef<Group>(null), useRef<Group>(null)];
  const shoulders = [useRef<Group>(null), useRef<Group>(null)];
  const elbows = [useRef<Group>(null), useRef<Group>(null)];
  const amount = useRef(0);
  const phase = useRef(0);
  const wave = useRef(0);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => invalidate(), [walking, waving, invalidate]);

  useSmooth([walking ? 1 : 0, waving ? 1 : 0], ([w, a]) => {
    amount.current = w!;
    wave.current = a!;
  });

  useFrame((_, dt) => {
    if (walking || waving) phase.current += Math.min(dt, 0.05) * 7.5;
    const s = Math.sin(phase.current);
    const k = amount.current;
    for (const i of [0, 1]) {
      const side = i === 0 ? 1 : -1;
      if (hips[i]!.current) hips[i]!.current!.rotation.z = side * s * 0.5 * k;
      const bend = Math.max(0, -side * Math.cos(phase.current)) * 0.75 * k;
      if (knees[i]!.current) knees[i]!.current!.rotation.z = -bend - 0.02;
      const raise = i === 0 ? wave.current : 0;
      if (shoulders[i]!.current) {
        shoulders[i]!.current!.rotation.z = -side * s * 0.45 * k * (1 - raise) + raise * 2.6;
        shoulders[i]!.current!.rotation.x = side * -0.08;
      }
      if (elbows[i]!.current)
        elbows[i]!.current!.rotation.z =
          0.18 + 0.3 * k * (1 - raise) + raise * (0.4 + 0.45 * Math.sin(phase.current * 1.8));
    }
    if (body.current) body.current.position.y = Math.abs(Math.cos(phase.current)) * 16 * k - 8 * k;
    if (walking || waving || k > 0.001 || wave.current > 0.001) invalidate();
  });

  return (
    <group rotation={[0, facing === 1 ? 0 : Math.PI, 0]}>
      <group ref={body}>
        {/* Torso, neck and head. */}
        <mesh position={[0, 1185, 0]} scale={[0.62, 1, 1]} castShadow>
          <capsuleGeometry args={[172, 300, 12, 32]} />
          <Material color={SHIRT} roughness={0.9} />
        </mesh>
        <mesh position={[0, 925, 0]} scale={[0.72, 0.62, 1]} castShadow>
          <sphereGeometry args={[165, 32, 20]} />
          <Material color={TROUSERS} roughness={0.88} />
        </mesh>
        <mesh position={[4, 1490, 0]}>
          <cylinderGeometry args={[52, 60, 110, 24]} />
          <Material color={SKIN} roughness={0.6} />
        </mesh>
        <mesh position={[14, 1612, 0]} scale={[0.92, 1.18, 0.82]} castShadow>
          <sphereGeometry args={[98, 36, 28]} />
          <Material color={SKIN} roughness={0.55} />
        </mesh>
        <mesh position={[106, 1602, 0]} rotation={[0, 0, -0.35]}>
          <coneGeometry args={[14, 42, 14]} />
          <Material color={SKIN} roughness={0.55} />
        </mesh>
        <mesh position={[-6, 1634, 0]} scale={[0.98, 1.13, 0.9]} rotation={[0, 0, 0.5]}>
          <sphereGeometry args={[102, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
          <Material color="#2a1c14" roughness={0.95} />
        </mesh>

        {[0, 1].map((i) => {
          const z = i === 0 ? 1 : -1;
          return (
            <group key={i}>
              <group ref={hips[i]} position={[0, 900, z * 88]}>
                <Limb
                  upper={420}
                  lower={400}
                  radius={74}
                  top={TROUSERS}
                  bottom={TROUSERS}
                  joint={knees[i]!}
                  end={
                    <RoundedBox size={[260, 78, 96]} radius={26} position={[48, -40, 0]}>
                      <Material color="#ece9e2" roughness={0.6} />
                    </RoundedBox>
                  }
                />
              </group>
              <group ref={shoulders[i]} position={[0, 1395, z * 188]}>
                <Limb
                  upper={290}
                  lower={250}
                  radius={48}
                  top={SHIRT}
                  bottom={SKIN}
                  joint={elbows[i]!}
                  end={
                    <mesh position={[6, -34, 0]} scale={[0.75, 1.25, 0.45]}>
                      <sphereGeometry args={[52, 20, 14]} />
                      <Material color={SKIN} roughness={0.6} />
                    </mesh>
                  }
                />
              </group>
            </group>
          );
        })}
      </group>
    </group>
  );
}
