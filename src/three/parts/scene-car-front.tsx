/**
 * Lesson 17.5: the front of a car in a garage at night, with the bonnet off
 * over the battery, the fuse box and the headlight relay. The headlights take
 * their brightness from the simulation; a blown fuse, a wire touching the
 * bodywork and the closed relay all show. Generic car, no brand.
 */
import { useMemo, useRef } from 'react';
import { DoubleSide, Object3D, Shape, type SpotLight } from 'three';
import { formatNumber } from '../core/format';
import { emission, GlowSprite } from '../fx/glow';
import { Sparks } from '../fx/Sparks';
import { Smoke } from '../fx/Smoke';
import { Material } from '../materials/Material';
import { useDisposable, Wire } from '../shapes/Wire';
import type { PartMeta, PartProps, Vec3 } from '../types';
import { extrudeAlongX } from './_em-geometry';
import { roundedBoxGeometry } from './_passive-common';
import { Shadowed, Slab, Sun } from './_scene-kit';
import CarBattery from './car-battery';
import FuseBlade from './fuse-blade';
import Relay from './relay';

export interface CarFrontProps {
  left?: number;
  right?: number;
  relayOn?: boolean;
  fuseBlown?: boolean;
  fuseAmps?: number;
  /** The headlight wire touches the bodywork. */
  short?: boolean;
}

const HALF = 830;
const LAMP: Vec3 = [600, 640, 760];

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  const level = (v: unknown) => Math.min(1.2, Math.max(0, Number(v) || 0));
  return {
    left: level(p.left),
    right: level(p.right),
    relayOn: p.relayOn === true,
    fuseBlown: p.fuseBlown === true,
    fuseAmps: Number(p.fuseAmps) === 5 ? 5 : 15,
    short: p.short === true,
  };
};

export const meta: PartMeta = {
  id: 'scene-car-front',
  label: 'Frente do carro com os faróis',
  category: 'cenas',
  summary:
    'Frente de um carro sem o capô: bateria, fusível e relé do farol, e os dois faróis iluminando o chão conforme a simulação.',
  defaults: { left: 1, right: 1, relayOn: true, fuseBlown: false, fuseAmps: 15, short: false },
  controls: {
    left: { kind: 'number', label: 'Farol esquerdo', min: 0, max: 1, step: 0.05 },
    right: { kind: 'number', label: 'Farol direito', min: 0, max: 1, step: 0.05 },
    relayOn: { kind: 'toggle', label: 'Relé atracado' },
    fuseBlown: { kind: 'toggle', label: 'Fusível rompido' },
    fuseAmps: {
      kind: 'select',
      label: 'Fusível',
      options: [
        { value: 15, label: '15 A' },
        { value: 5, label: '5 A' },
      ],
    },
    short: { kind: 'toggle', label: 'Fio encostado na carroceria' },
  },
  annotations: [
    { at: [430, 960, 280], text: 'Bateria de 12 V' },
    { at: [-190, 940, 330], text: 'Fusível do farol' },
    { at: [-400, 950, 330], text: 'Relé do farol' },
    { at: [LAMP[0], LAMP[1], LAMP[2] + 30], text: 'Farol: 55 W em 12 V' },
  ],
  describe: (props) => {
    const p = resolve(props);
    const lit = Math.max(p.left, p.right) > 0.05;
    return `Frente do carro sem o capô. Relé ${p.relayOn ? 'atracado' : 'em repouso'}, fusível de ${formatNumber(p.fuseAmps)} A ${p.fuseBlown ? 'rompido' : 'inteiro'}, faróis ${lit ? 'acesos' : 'apagados'}${p.short ? ' e o fio do farol encostado na carroceria' : ''}.`;
  },
  view: [-0.34, 0.95, 1],
  stage: {
    environment: 'interno',
    environmentIntensity: 0.5,
    background: '#1a1f27',
    surface: false,
    margin: 0.72,
  },
};

const PAINT = { color: '#9e1b20', roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.06 };

/** Side outline of the front wing (z forward, y up), with the wheel arch. */
function wingShape() {
  const s = new Shape();
  s.moveTo(-760, 260);
  s.lineTo(-330, 260);
  s.absarc(0, 300, 345, Math.PI + 0.1, -0.1, true);
  s.lineTo(640, 270);
  s.quadraticCurveTo(720, 300, 725, 420);
  s.quadraticCurveTo(740, 660, 660, 745);
  s.quadraticCurveTo(300, 850, -760, 905);
  s.closePath();
  return s;
}

function Wheel({ x }: { x: number }) {
  const spokes = Array.from({ length: 5 }, (_, i) => (i * 2 * Math.PI) / 5);
  return (
    <group position={[x, 300, 0]} rotation={[0, 0, Math.PI / 2]}>
      <mesh>
        <torusGeometry args={[232, 74, 20, 64]} />
        <Material preset="rubber" />
      </mesh>
      <group rotation={[Math.PI / 2, 0, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[176, 176, 90, 48, 1, true]} />
          <Material preset="aluminum" side={DoubleSide} />
        </mesh>
      </group>
      {spokes.map((a) => (
        <group key={a} rotation={[0, a, 0]}>
          <Slab
            size={[150, 34, 46]}
            position={[92, x > 0 ? -40 : 40, 0]}
            radius={8}
            color="#c5c8cc"
            metalness={0.9}
            roughness={0.3}
          />
        </group>
      ))}
    </group>
  );
}

function Headlight({ side, level }: { side: 1 | -1; level: number }) {
  const light = useRef<SpotLight>(null);
  const goal = useMemo(() => new Object3D(), []);
  const x = side * LAMP[0];
  return (
    <group position={[x, LAMP[1], LAMP[2]]}>
      <group rotation={[0, side * 0.22, 0]}>
        <Slab
          size={[330, 190, 150]}
          position={[0, 0, -92]}
          radius={40}
          color="#17181b"
          roughness={0.4}
        />
        <mesh position={[0, 0, -22]} rotation={[-Math.PI / 2, 0, 0]}>
          <sphereGeometry args={[82, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <Material preset="chrome" side={DoubleSide} {...emission('#fff0cf', level * 0.35, 3)} />
        </mesh>
        <mesh position={[0, 0, -40]}>
          <sphereGeometry args={[17, 20, 14]} />
          <Material color="#fff" {...emission('#fff3d6', level)} />
        </mesh>
        <mesh
          geometry={useDisposable(() => roundedBoxGeometry(320, 180, 26, 12, 3), [])}
          position={[0, 0, -12]}
        >
          <Material
            color="#eef4fa"
            transparent
            opacity={0.22}
            roughness={0.05}
            depthWrite={false}
          />
        </mesh>
      </group>
      <GlowSprite
        color="#ffeec6"
        intensity={Math.min(1, level)}
        size={520}
        position={[0, 0, 30]}
        always
      />
      <primitive object={goal} position={[side * 60, -700, 1500]} />
      <spotLight
        ref={(l) => {
          light.current = l;
          if (l) l.target = goal;
        }}
        position={[0, 0, 20]}
        color="#ffe9c0"
        intensity={level * 5e6}
        angle={0.6}
        penumbra={0.55}
      />
    </group>
  );
}

export default function CarFront(props: CarFrontProps) {
  const p = resolve(props as PartProps);
  const wing = useDisposable(() => extrudeAlongX(wingShape(), 120), []);
  const bumper = useDisposable(() => roundedBoxGeometry(1700, 330, 230, 90, 8), []);
  const arc = p.short && !p.fuseBlown;
  return (
    <Shadowed>
      <Slab size={[2300, 60, 2700]} position={[0, -30, 480]} finish="concreto" />
      {/* Wings: the outline is drawn with +x forward, so turn it to face z. */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (HALF - 60), 0, 0]}>
          <mesh geometry={wing} position={[-60, 0, 0]}>
            <Material {...PAINT} />
          </mesh>
        </group>
      ))}
      <Wheel x={HALF - 60} />
      <Wheel x={-HALF + 60} />
      <mesh geometry={bumper} position={[0, 400, 690]}>
        <Material {...PAINT} />
      </mesh>
      <Slab
        size={[900, 130, 40]}
        position={[0, 410, 796]}
        radius={18}
        color="#111214"
        roughness={0.6}
      />
      <Slab
        size={[420, 100, 8]}
        position={[0, 555, 812]}
        radius={3}
        color="#eceeef"
        roughness={0.45}
      />
      <Slab
        size={[860, 170, 60]}
        position={[0, 680, 716]}
        radius={24}
        color="#141518"
        roughness={0.5}
      />
      {Array.from({ length: 5 }, (_, i) => (
        <Slab
          key={i}
          size={[840, 9, 24]}
          position={[0, 616 + i * 32, 744]}
          radius={3}
          color="#c9ccd0"
          metalness={0.9}
          roughness={0.25}
        />
      ))}
      {/* Engine bay. */}
      <Slab size={[1420, 40, 1400]} position={[0, 520, -40]} color="#24262a" roughness={0.8} />
      <Slab size={[1480, 440, 40]} position={[0, 700, -740]} color="#2a2c30" roughness={0.8} />
      <Slab
        size={[620, 260, 480]}
        position={[-60, 680, -250]}
        radius={30}
        color="#4b4f55"
        metalness={0.6}
        roughness={0.5}
      />
      <Slab
        size={[540, 60, 360]}
        position={[-60, 836, -250]}
        radius={24}
        color="#1b1c1f"
        roughness={0.55}
      />
      {[-160, -60, 40].map((x) => (
        <mesh key={x} position={[x, 872, -250]}>
          <cylinderGeometry args={[28, 32, 30, 24]} />
          <Material preset="absDark" />
        </mesh>
      ))}
      <Slab
        size={[720, 330, 60]}
        position={[0, 700, 610]}
        radius={8}
        color="#30343a"
        metalness={0.7}
        roughness={0.5}
      />
      <group position={[400, 600, 300]} scale={1.35}>
        <CarBattery cablesConnected />
      </group>
      {/* Fuse box, open, with one large blade fuse and the relay. */}
      <Slab
        size={[560, 250, 260]}
        position={[-300, 660, 330]}
        radius={12}
        color="#1a1b1e"
        roughness={0.55}
      />
      <group position={[-150, 785, 330]} scale={6}>
        <FuseBlade amps={p.fuseAmps} blown={p.fuseBlown} />
      </group>
      <group position={[-420, 785, 330]} scale={6}>
        <Relay energized={p.relayOn} transparentCover />
      </group>
      <Wire
        points={[
          [300, 760, 250],
          [150, 800, 420],
          [0, 800, 430],
          [-80, 790, 360],
        ]}
        radius={8}
        smooth
        material={{ preset: 'pvc', color: '#c4231c' }}
      />
      {[-1, 1].map((s) => (
        <Wire
          key={s}
          points={[
            [-430, 780, 440],
            [s * 200 - 100, 790, 560],
            [s * 480, 760, 600],
            [s * 590, 680, 660],
          ]}
          radius={6}
          smooth
          material={{ preset: 'pvc', color: '#e2b21c' }}
        />
      ))}
      {p.short && (
        <Wire
          points={[
            [480, 762, 600],
            [600, 850, 540],
            [690, 846, 470],
          ]}
          radius={6}
          smooth
          material={{ preset: 'pvc', color: '#e2b21c' }}
        />
      )}
      <Sparks position={[695, 846, 465]} rate={arc ? 1 : 0} />
      <Smoke
        position={[-190, 850, 340]}
        radius={20}
        height={420}
        intensity={p.fuseBlown && p.short ? 0.35 : 0}
      />
      {/* The bonnet is off, and a work light hangs over the engine bay. */}
      <pointLight position={[-250, 1750, 700]} color="#fff4e0" intensity={2.6e6} />
      <Headlight side={1} level={p.left} />
      <Headlight side={-1} level={p.right} />
      <Sun
        from={[1800, 4200, 2600]}
        target={[0, 500, 300]}
        radius={2600}
        intensity={1.9}
        color="#dfe8ff"
      />
    </Shadowed>
  );
}
