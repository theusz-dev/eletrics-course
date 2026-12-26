/**
 * A modern onshore wind turbine in its real size (generic, no make): a
 * 105 m steel tower, the nacelle on top with the drivetrain inside, and a
 * three-blade rotor of 150 m on a hub with the pitch drives. Typical of the
 * 4 MW to 6 MW machines built in Brazil in the 2020s.
 *
 * Inside the nacelle (exploded view lifts the cover): main shaft and main
 * bearing, gearbox, generator, power converter cabinet, yaw drives that turn
 * the nacelle on the tower top, and the wind vane and anemometer on the
 * roof. The step-up transformer stands at the foot of the tower.
 *
 * `pitch` turns the blades (0° working, 90° feathered); `running` spins the
 * rotor at `rpm` (true speed, about 5 to 11 rpm).
 */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { BufferGeometry, DoubleSide, Float32BufferAttribute, type Group } from 'three';
import { formatNumber } from '../core/format';
import { useReducedMotion } from '../core/motion';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta, PartProps } from '../types';

export interface WindTurbineProps {
  /** Blade pitch (degrees): 0 working, 90 feathered. */
  pitch?: number;
  running?: boolean;
  rpm?: number;
}

const TOWER_H = 105_000;
const ROTOR_R = 75_000;
const HUB_R = 2_000;
const HUB_Z = 7_000;
const HUB_Y = TOWER_H + 2_600;

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    pitch: Math.min(Math.max(Number(p.pitch), 0), 90),
    running: p.running === true,
    rpm: Math.min(Math.max(Number(p.rpm), 0), 12),
  };
};

export const meta: PartMeta = {
  id: 'wind-turbine',
  label: 'Aerogerador',
  category: 'energia',
  summary:
    'Aerogerador de 150 m de rotor numa torre de 105 m, em tamanho real, com a nacele aberta: eixo, caixa multiplicadora, gerador, conversor e motores de giro.',
  defaults: { pitch: 0, running: false, rpm: 9 },
  controls: {
    pitch: {
      kind: 'number',
      label: 'Ângulo de passo das pás',
      min: 0,
      max: 90,
      step: 1,
      unit: '°',
    },
    running: { kind: 'toggle', label: 'Girando' },
    rpm: { kind: 'number', label: 'Rotação', min: 0, max: 12, step: 0.5, unit: 'rpm' },
  },
  annotations: [
    { at: [0, 0, 0], anchor: 'wt-blade', text: 'Pá de 73 m, de fibra de vidro e carbono' },
    { at: [0, 0, 0], anchor: 'wt-hub', text: 'Cubo: os motores de passo giram cada pá' },
    { at: [0, 0, 0], anchor: 'wt-shaft', text: 'Eixo principal e mancal', exploded: true },
    {
      at: [0, 0, 0],
      anchor: 'wt-gearbox',
      text: 'Caixa multiplicadora: de 9 rpm para mais de 1.000 rpm',
      exploded: true,
    },
    { at: [0, 0, 0], anchor: 'wt-generator', text: 'Gerador', exploded: true },
    {
      at: [0, 0, 0],
      anchor: 'wt-converter',
      text: 'Conversor: liga o gerador à rede',
      exploded: true,
    },
    {
      at: [0, 0, 0],
      anchor: 'wt-yaw',
      text: 'Motores de giro: viram a nacele para o vento',
      exploded: true,
    },
    { at: [0, 0, 0], anchor: 'wt-vane', text: 'Anemômetro e biruta' },
    { at: [0, 0, 0], anchor: 'wt-transformer', text: 'Transformador elevador, no pé da torre' },
  ],
  explode: true,
  describe: (props) => {
    const p = resolve(props);
    return `Aerogerador com torre de aço de 105 m e rotor de três pás com 150 m de diâmetro. As pás estão a ${formatNumber(Math.round(p.pitch), 2)}° de passo${p.pitch > 60 ? ', em bandeira' : ''}${p.running ? ` e o rotor gira a ${formatNumber(p.rpm, 1)} rpm` : ' e o rotor está parado'}. A nacele leva o eixo principal, a caixa multiplicadora, o gerador e o conversor; o transformador fica no pé da torre.`;
  },
  view: [0.85, 0.25, 1],
  ground: 'nenhum',
  stage: { environment: 'externo', surface: false, toneMapping: 'agx', margin: 1.1 },
  animated: (p) => p.running === true,
};

/** Chord (m) and twist (rad) along the blade, s from root (0) to tip (1). */
function section(s: number) {
  const chord =
    s < 0.05 ? 3.4 : s < 0.22 ? 3.4 + ((s - 0.05) / 0.17) * 1.6 : 5 - ((s - 0.22) / 0.78) * 4.2;
  const thick = s < 0.05 ? 1 : Math.max(1 - (s - 0.05) * 3.2, 0.18);
  const twist = (s < 0.22 ? 0.26 : 0.26 * (1 - (s - 0.22) / 0.78)) * 1;
  return { chord: chord * 1000, thick, twist };
}

/** Blade surface along local +y, from the hub (y = 0) to the tip. */
function bladeGeometry(length: number) {
  const n = 40;
  const m = 18;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    const { chord, thick, twist } = section(s);
    const y = s * length;
    for (let j = 0; j < m; j++) {
      const u = (j / m) * Math.PI * 2;
      // Leading edge at x = −0,3 c, trailing edge at +0,7 c; rounder towards the root.
      const x = chord * (0.5 - 0.5 * Math.cos(u) - 0.3);
      const z = 0.5 * chord * thick * Math.sin(u) * (s < 0.05 ? 1 : 0.6);
      const xr = x * Math.cos(twist) - z * Math.sin(twist);
      const zr = x * Math.sin(twist) + z * Math.cos(twist);
      pos.push(xr, y, zr);
    }
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = i * m + j;
      const b = i * m + ((j + 1) % m);
      const c = a + m;
      const d = b + m;
      idx.push(a, c, b, b, c, d);
    }
  const tip = pos.length / 3;
  pos.push(0, length + 300, 0);
  for (let j = 0; j < m; j++) idx.push(n * m + j, tip, n * m + ((j + 1) % m));
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export default function WindTurbine(props: WindTurbineProps) {
  const p = resolve(props as PartProps);
  const reduced = useReducedMotion();
  const rotor = useRef<Group>(null);
  useFrame((_, dt) => {
    if (!rotor.current || !p.running) return;
    const rps = (reduced ? Math.min(p.rpm, 2) : p.rpm) / 60;
    rotor.current.rotation.z -= 2 * Math.PI * rps * Math.min(dt, 0.05);
  });
  const blade = useDisposable(() => bladeGeometry(ROTOR_R - HUB_R), []);
  const white = <Material preset="absWhite" color="#eef0f0" roughness={0.45} />;
  const pitch = (p.pitch * Math.PI) / 180;

  return (
    <group>
      {/* Foundation and tower. */}
      <mesh position={[0, 400, 0]}>
        <cylinderGeometry args={[9_000, 10_000, 800, 48]} />
        <Material preset="ceramicTan" color="#9c968c" roughness={0.9} />
      </mesh>
      <mesh position={[0, 800 + TOWER_H / 2 - 400, 0]}>
        <cylinderGeometry args={[1_600, 2_300, TOWER_H - 800, 48]} />
        {white}
      </mesh>
      <mesh position={[2_300, 800 + 1_100, 0]}>
        <boxGeometry args={[60, 2_200, 1_000]} />
        <Material preset="steel" color="#7c858c" />
      </mesh>
      {/* Step-up transformer at the foot of the tower. */}
      <mesh position={[6_000, 800 + 1_200, 4_000]}>
        <boxGeometry args={[3_000, 2_400, 2_200]} />
        <Material preset="steel" color="#8a9a8f" roughness={0.6} />
      </mesh>
      <Anchor name="wt-transformer" position={[6_000, 3_400, 4_000]} />
      {/* Nacelle: bed plate and the inside, then the cover that lifts away. */}
      <group position={[0, TOWER_H, 0]}>
        <mesh position={[0, 400, -1_000]}>
          <boxGeometry args={[3_600, 800, 11_000]} />
          <Material preset="steel" color="#56606a" roughness={0.6} />
        </mesh>
        {Array.from({ length: 6 }, (_, k) => {
          const a = (k / 6) * Math.PI * 2;
          return (
            <mesh key={k} position={[Math.cos(a) * 1_300, 1_200, Math.sin(a) * 1_300]}>
              <cylinderGeometry args={[220, 220, 900, 16]} />
              <Material preset="steel" color="#3f6f8f" />
            </mesh>
          );
        })}
        <Anchor name="wt-yaw" position={[1_300, 1_300, 0]} />
        {/* Main shaft and bearing. */}
        <mesh position={[0, 2_600, 3_000]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[500, 500, 4_000, 32]} />
          <Material preset="steel" roughness={0.3} />
        </mesh>
        <mesh position={[0, 2_600, 3_400]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1_000, 1_000, 900, 32]} />
          <Material preset="steel" color="#3f6f8f" />
        </mesh>
        <Anchor name="wt-shaft" position={[0, 3_700, 3_400]} />
        {/* Gearbox. */}
        <mesh position={[0, 2_500, 200]}>
          <boxGeometry args={[2_800, 2_800, 2_400]} />
          <Material preset="steel" color="#5d7f9a" roughness={0.5} />
        </mesh>
        <Anchor name="wt-gearbox" position={[0, 3_900, 200]} />
        {/* Generator. */}
        <mesh position={[0, 2_300, -2_700]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1_200, 1_200, 2_600, 40]} />
          <Material preset="steel" color="#3c4650" roughness={0.5} />
        </mesh>
        <Anchor name="wt-generator" position={[0, 3_500, -2_700]} />
        {/* Converter cabinet. */}
        <mesh position={[0, 1_800, -5_600]}>
          <boxGeometry args={[2_600, 2_200, 1_200]} />
          <Material preset="absBeige" color="#d9d6cc" />
        </mesh>
        <Anchor name="wt-converter" position={[0, 2_900, -5_600]} />
        <Explode offset={[0, 8_000, 0]}>
          <mesh position={[0, 2_400, -1_000]}>
            <boxGeometry args={[4_200, 4_000, 12_000]} />
            <Material preset="absWhite" color="#eef0f0" roughness={0.45} side={DoubleSide} />
          </mesh>
          {/* Wind vane and anemometer on the roof. */}
          <mesh position={[0, 5_200, -6_000]}>
            <cylinderGeometry args={[60, 60, 1_600, 8]} />
            <Material preset="steel" />
          </mesh>
          <mesh position={[0, 6_000, -6_000]}>
            <sphereGeometry args={[220, 16, 8]} />
            <Material preset="absRed" />
          </mesh>
          <Anchor name="wt-vane" position={[0, 6_200, -6_000]} />
        </Explode>
      </group>
      {/* Rotor: hub, spinner and blades. */}
      <group position={[0, HUB_Y, HUB_Z]} ref={rotor}>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 800]}>
          <sphereGeometry args={[HUB_R + 600, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          {white}
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[HUB_R + 600, HUB_R + 600, 1_800, 32]} />
          {white}
        </mesh>
        <Anchor name="wt-hub" position={[0, HUB_R + 800, 900]} />
        {[0, 1, 2].map((k) => (
          <group key={k} rotation={[0, 0, (k / 3) * Math.PI * 2]}>
            <group position={[0, HUB_R, 0]} rotation={[0, pitch, 0]}>
              <mesh geometry={blade}>
                <Material preset="absWhite" color="#f2f3f3" roughness={0.4} side={DoubleSide} />
              </mesh>
              {k === 0 && <Anchor name="wt-blade" position={[1_500, ROTOR_R * 0.55, 0]} />}
            </group>
          </group>
        ))}
      </group>
    </group>
  );
}
