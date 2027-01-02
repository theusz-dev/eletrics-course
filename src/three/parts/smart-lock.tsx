/**
 * Front door with the connected lock of module 51: keypad with lit digits,
 * status light, lever handle, and a deadbolt that leaves the edge of the
 * door. The door swings open when the lock obeys, right or wrong.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import type { Group } from 'three';
import { useNextFrame } from '../core/pace';
import { useReducedMotion } from '../core/motion';
import { emission, GlowSprite } from '../fx/glow';
import { Material } from '../materials/Material';
import type { PartMeta, PartProps, Vec3 } from '../types';
import { Display, RoundedBox, Tag } from './_lesson-scene-kit';
import { FinishMaterial, Slab } from './_scene-kit';

export type LockLight = 'nenhuma' | 'azul' | 'verde' | 'vermelha' | 'laranja';

export interface SmartLockProps {
  open?: boolean;
  light?: LockLight;
  /** Digits typed so far, or a short word, shown over the keypad. */
  display?: string;
  /** Keypad digits lit. */
  keys?: boolean;
}

const LIGHTS: Record<LockLight, string> = {
  nenhuma: '#3a3f45',
  azul: '#3aa0ff',
  verde: '#2fe07a',
  vermelha: '#ff3b2b',
  laranja: '#ff9d2b',
};

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    open: p.open === true,
    light: (p.light as LockLight) in LIGHTS ? (p.light as LockLight) : 'nenhuma',
    display: String(p.display ?? ''),
    keys: p.keys !== false,
  };
};

export const meta: PartMeta = {
  id: 'smart-lock',
  label: 'Porta com fechadura eletrônica',
  category: 'cenas',
  summary:
    'Uma porta de madeira com fechadura conectada: teclado, luz de estado e trinco movido por motor.',
  defaults: { open: false, light: 'azul', display: '', keys: true },
  controls: {
    open: { kind: 'toggle', label: 'Porta aberta' },
    light: {
      kind: 'select',
      label: 'Luz',
      options: [
        { value: 'nenhuma', label: 'Apagada' },
        { value: 'azul', label: 'Azul, esperando' },
        { value: 'verde', label: 'Verde, aceitou' },
        { value: 'vermelha', label: 'Vermelha, recusou' },
        { value: 'laranja', label: 'Laranja, recuperação' },
      ],
    },
    display: { kind: 'text', label: 'Mostrador' },
    keys: { kind: 'toggle', label: 'Teclado aceso' },
  },
  annotations: [
    { at: [-60, 190, 60], text: 'Teclado capacitivo, com mostrador' },
    { at: [-60, -28, 90], text: 'Maçaneta' },
    { at: [20, 70, 30], text: 'Trinco: um motor empurra a barra de aço' },
  ],
  describe: (props) => {
    const p = resolve(props);
    return `Porta de madeira com fechadura eletrônica, ${p.open ? 'aberta, com o trinco recolhido' : 'fechada, com o trinco no batente'}. Luz ${p.light}.${p.display ? ` O mostrador diz ${p.display}.` : ''}`;
  },
  view: [0.34, 0.14, 1],
  stage: {
    environment: 'interno',
    surface: false,
    margin: 0.8,
    background: '#d9d3c8',
    exposure: 1.1,
  },
};

const DOOR_W = 430;
const DOOR_H = 620;
const DOOR_T = 42;
/** The lock's vertical axis, measured from the free edge (x = 0). */
const AXIS = -66;

export default function SmartLock(props: SmartLockProps) {
  const p = resolve(props as PartProps);
  const leaf = useRef<Group>(null);
  const bolt = useRef<Group>(null);
  const t = useRef(p.open ? 1 : 0);
  const next = useNextFrame();
  const reduced = useReducedMotion();
  const goal = p.open ? 1 : 0;
  useEffect(() => next(), [goal, next]);
  useFrame((_, dt) => {
    const d = goal - t.current;
    t.current = reduced || Math.abs(d) < 0.002 ? goal : t.current + d * Math.min(1, dt * 4);
    const k = t.current;
    // The bolt goes in first, then the leaf turns.
    const inK = Math.min(1, k * 3);
    const turn = Math.max(0, (k - 0.25) / 0.75);
    if (leaf.current) leaf.current.rotation.y = -turn * 0.6;
    if (bolt.current) bolt.current.position.x = -24 * inK;
    if (t.current !== goal) next();
  });
  return (
    <group>
      <Surround />
      <group ref={leaf} position={[-DOOR_W, 0, -DOOR_T / 2]}>
        <group position={[DOOR_W, 0, DOOR_T / 2]}>
          <Leaf />
          <group ref={bolt}>
            <mesh position={[4, 70, -DOOR_T / 2]}>
              <boxGeometry args={[40, 30, 15]} />
              <Material preset="steel" roughness={0.22} />
            </mesh>
          </group>
          <mesh position={[-2, -40, -DOOR_T / 2]}>
            <boxGeometry args={[14, 22, 12]} />
            <Material preset="brass" roughness={0.3} />
          </mesh>
          <LockBody light={p.light} display={p.display} keys={p.keys} />
          <Handle />
        </group>
      </group>
    </group>
  );
}

/** Wall, jamb, strike plate and the hall behind the door. */
function Surround() {
  return (
    <group>
      {[1, -1].map((side) => {
        const x = side > 0 ? 0 : -DOOR_W - 4;
        return (
          <group key={side}>
            <Slab
              size={[90, DOOR_H + 70, 130]}
              position={[x + side * 97, 0, -71]}
              finish="reboco"
              color="#f4efe6"
            />
            <Slab
              size={[50, DOOR_H + 40, 138]}
              position={[x + side * 28, 0, -66]}
              finish="madeira"
              color="#d2a679"
              turn
            />
          </group>
        );
      })}
      <mesh position={[3.4, 70, -DOOR_T / 2]}>
        <boxGeometry args={[1.6, 86, 28]} />
        <Material preset="brushedAluminum" />
      </mesh>
      <mesh position={[2.4, 70, -DOOR_T / 2]}>
        <boxGeometry args={[1, 34, 18]} />
        <Material color="#15120f" roughness={1} />
      </mesh>
      {/* What shows when the door opens: a warm hall. */}
      <Slab
        size={[DOOR_W + 60, DOOR_H + 60, 8]}
        position={[-DOOR_W / 2, 0, -420]}
        finish="reboco"
        color="#ffe3b3"
      />
      <Slab
        size={[DOOR_W + 60, 10, 420]}
        position={[-DOOR_W / 2, -DOOR_H / 2 - 20, -230]}
        finish="tacos"
      />
      <GlowSprite color="#ffd68a" intensity={0.5} size={520} position={[-DOOR_W / 2, 60, -380]} />
    </group>
  );
}

/** The door leaf with two sunk panels. */
function Leaf() {
  const x = -DOOR_W / 2;
  const wood = '#e0b083';
  return (
    <group>
      <Slab
        size={[DOOR_W - 2, DOOR_H, DOOR_T]}
        position={[x - 1, 0, -DOOR_T / 2]}
        finish="madeira"
        color={wood}
        turn
        radius={2}
      />
      {[150, -165].map((y, i) => (
        <group key={y} position={[x - 66, y, 0]}>
          <RoundedBox size={[246, i ? 250 : 270, 5]} radius={2}>
            <FinishMaterial finish="madeira" color="#a87a50" />
          </RoundedBox>
          <RoundedBox size={[222, i ? 226 : 246, 9]} radius={4}>
            <FinishMaterial finish="madeira" color={wood} />
          </RoundedBox>
        </group>
      ))}
    </group>
  );
}

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

function LockBody({ light, display, keys }: { light: LockLight; display: string; keys: boolean }) {
  const color = LIGHTS[light];
  const on = light !== 'nenhuma';
  return (
    <group position={[AXIS, 120, 0]}>
      <RoundedBox size={[82, 250, 24]} radius={11} position={[0, 0, 13]}>
        <Material preset="brushedAluminum" color="#7e848b" roughness={0.34} />
      </RoundedBox>
      <RoundedBox size={[74, 242, 6]} radius={2.8} position={[0, 0, 25]}>
        <Material color="#0c0e11" roughness={0.12} clearcoat={1} clearcoatRoughness={0.05} />
      </RoundedBox>
      <Display
        text={display || ' '}
        width={58}
        height={26}
        position={[0, 92, 28.4]}
        color="#9fdcff"
      />
      {DIGITS.map((d, i) => (
        <group key={d} position={[((i % 3) - 1) * 21, 50 - Math.floor(i / 3) * 24, 28.3]}>
          <mesh>
            <ringGeometry args={[8.2, 8.9, 40]} />
            <Material color="#39434e" {...emission('#8fd0ff', keys ? 0.35 : 0, 1)} />
          </mesh>
          <Tag text={d} width={12} height={12} color={keys ? '#d8efff' : '#4b535c'} />
        </group>
      ))}
      <mesh position={[0, -74, 28.4]}>
        <ringGeometry args={[11, 14, 64]} />
        <Material color={color} {...emission(color, on ? 1 : 0, 2.4)} />
      </mesh>
      <GlowSprite color={color} intensity={on ? 0.75 : 0} size={95} position={[0, -74, 33]} />
      <mesh position={[0, -104, 28.4]}>
        <cylinderGeometry args={[4, 4, 2, 30]} />
        <Material preset="steel" />
      </mesh>
    </group>
  );
}

/** Lever handle on a rose, pointing away from the edge. */
function Handle() {
  const y = -62;
  const at = (x: number, z: number): Vec3 => [AXIS + x, y, z];
  return (
    <group>
      <mesh position={at(0, 5)} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[27, 29, 10, 72]} />
        <Material preset="brushedAluminum" color="#a9adb2" />
      </mesh>
      <mesh position={at(0, 27)} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[10, 11, 38, 48]} />
        <Material preset="brushedAluminum" color="#a9adb2" />
      </mesh>
      <RoundedBox size={[128, 21, 13]} radius={6} position={at(-52, 48)}>
        <Material preset="brushedAluminum" color="#b5b9be" roughness={0.26} />
      </RoundedBox>
    </group>
  );
}
