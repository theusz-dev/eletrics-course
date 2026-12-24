/**
 * Lesson 13.2: a tabletop model of a street, with the gate receiver and its
 * wire antenna at one end and a person with the remote at the other. The
 * waves leave the remote and fade; the obstacles stand in the way; the LED of
 * the receiver lights when the signal gets there. Not to scale: the receiver
 * is huge and the distance is compressed (square root).
 */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { DoubleSide, type Group, type Mesh, type MeshBasicMaterial } from 'three';
import { formatNumber } from '../core/format';
import { useReducedMotion } from '../core/motion';
import { FONT_SANS, fitText, useCanvasTexture } from '../materials/textures';
import { Material } from '../materials/Material';
import type { PartAnnotation, PartMeta, PartProps } from '../types';
import { Plant } from './_scene-furniture';
import { Person, PilotLed, Shadowed, Slab, Sun, useGlide } from './_scene-kit';

export interface RadioLinkProps {
  /** Wire of the receiver antenna (cm). */
  antenna?: number;
  /** Distance of the remote (m) and the estimated range (m). */
  distance?: number;
  range?: number;
  brick?: boolean;
  concrete?: boolean;
  steel?: boolean;
  /** Receiver inside a metal box. */
  box?: boolean;
  /** Houses and trees along the street. */
  street?: boolean;
  /** Remote button held. */
  sending?: boolean;
}

const MAX_M = 200;
const X0 = -2900;
const LENGTH = 6300;
/** Position along the street for a distance (m). */
const along = (m: number) =>
  X0 + 620 + Math.sqrt(Math.min(Math.max(m, 0), MAX_M) / MAX_M) * (LENGTH - 1000);
const Y_WAVE = 1150;
const RINGS = 5;

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    antenna: Math.min(35, Math.max(0, Number(p.antenna) || 0)),
    distance: Math.min(MAX_M, Math.max(1, Number(p.distance) || 1)),
    range: Math.max(0, Number(p.range) || 0),
    brick: p.brick === true,
    concrete: p.concrete === true,
    steel: p.steel === true,
    box: p.box === true,
    street: p.street !== false,
    sending: p.sending !== false,
  };
};

export const meta: PartMeta = {
  id: 'scene-radio-link',
  label: 'Controle remoto e receptor na rua',
  category: 'cenas',
  summary:
    'Maquete de uma rua, fora de escala: o receptor com a antena de fio, os obstáculos e uma pessoa com o controle, com as ondas chegando ou não.',
  defaults: {
    antenna: 17,
    distance: 30,
    range: 60,
    brick: false,
    concrete: false,
    steel: false,
    box: false,
    street: true,
    sending: true,
  },
  controls: {
    antenna: { kind: 'number', label: 'Fio da antena', min: 0, max: 35, step: 0.5, unit: 'cm' },
    distance: { kind: 'number', label: 'Distância', min: 1, max: 200, step: 1, unit: 'm' },
    range: { kind: 'number', label: 'Alcance', min: 0, max: 200, step: 1, unit: 'm' },
    brick: { kind: 'toggle', label: 'Muro de tijolo' },
    concrete: { kind: 'toggle', label: 'Parede de concreto' },
    steel: { kind: 'toggle', label: 'Portão de chapa' },
    box: { kind: 'toggle', label: 'Caixa de metal' },
    street: { kind: 'toggle', label: 'Casas e árvores' },
    sending: { kind: 'toggle', label: 'Botão apertado' },
  },
  annotations: (props) => {
    const p = resolve(props);
    const notes: PartAnnotation[] = [
      { at: [X0 + 300, 1000, 0], text: 'Receptor da central (muito ampliado)' },
      { at: [X0 + 420, 1150 + p.antenna * 22, 0], text: 'Antena de fio' },
      { at: [along(p.distance), 1500, 0], text: 'Pessoa com o controle' },
    ];
    return notes;
  },
  describe: (props) => {
    const p = resolve(props);
    const things = [
      p.brick && 'muro de tijolo',
      p.concrete && 'parede de concreto',
      p.steel && 'portão de chapa',
      p.box && 'caixa de metal em volta do receptor',
    ].filter(Boolean);
    return `Maquete fora de escala: pessoa com o controle a ${formatNumber(p.distance)} m do receptor, que tem ${formatNumber(p.antenna, 1)} cm de antena. ${things.length ? `No caminho: ${things.join(', ')}.` : 'Nada no caminho.'} O sinal ${p.distance <= p.range ? 'chega e o LED do receptor acende' : 'não chega ao receptor'}.`;
  },
  animated: (props) => resolve(props).sending,
  view: [0.12, 0.42, 1],
  stage: {
    environment: 'externo',
    environmentIntensity: 0.75,
    background: '#bcd3e6',
    surface: false,
    margin: 0.84,
  },
};

const MARKS = [10, 50, 100, 200];

function drawMarks(c: CanvasRenderingContext2D, w: number, h: number) {
  c.fillStyle = '#f4f1e6';
  for (const m of MARKS) {
    const x = ((along(m) - X0) / LENGTH) * w;
    c.fillRect(x - 4, 0, 8, h * 0.4);
    fitText(c, `${m} m`, x, h * 0.72, w * 0.1, h * 0.5, { weight: 800, family: FONT_SANS });
  }
}

/** Rings leaving the remote; they stop short when the signal is too weak. */
function Waves({ from, reach, ok }: { from: number; reach: number; ok: boolean }) {
  const rings = useRef<(Mesh | null)[]>([]);
  const reduced = useReducedMotion();
  useFrame(({ clock }) => {
    rings.current.forEach((ring, i) => {
      if (!ring) return;
      const t = ((reduced ? 0.6 : clock.elapsedTime * 0.45) + i / RINGS) % 1;
      const r = 120 + t * reach;
      ring.scale.setScalar(r);
      (ring.material as MeshBasicMaterial).opacity = (1 - t * (ok ? 0.75 : 1)) * 0.75;
    });
  });
  return (
    <group position={[from, Y_WAVE, 60]} rotation={[0, 0, Math.PI]}>
      {Array.from({ length: RINGS }, (_, i) => (
        <mesh
          key={i}
          ref={(m) => {
            rings.current[i] = m;
          }}
          userData={{ noShadow: true }}
        >
          {/* An arc of 70° towards the receiver, one unit in radius. */}
          <ringGeometry args={[0.965, 1, 48, 1, -0.6, 1.2]} />
          <meshBasicMaterial
            color={ok ? '#1f6fe0' : '#d2452c'}
            transparent
            depthWrite={false}
            side={DoubleSide}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

function House({ x, color }: { x: number; color: string }) {
  return (
    <group position={[x, 0, -900]}>
      <Slab size={[900, 720, 560]} position={[0, 360, 0]} finish="reboco" color={color} />
      {[-1, 1].map((s) => (
        <group key={s} position={[0, 830, s * 165]} rotation={[s * 0.62, 0, 0]}>
          <Slab size={[1000, 40, 440]} position={[0, 0, 0]} color="#a8553a" roughness={0.85} />
        </group>
      ))}
      <Slab size={[170, 420, 16]} position={[-230, 210, 284]} finish="madeira" color="#8d6a4a" />
      <Slab size={[260, 210, 16]} position={[170, 420, 284]} color="#5d7f96" roughness={0.1} />
      <Slab size={[290, 20, 40]} position={[170, 306, 290]} color="#e9e6df" roughness={0.7} />
    </group>
  );
}

export default function RadioLink(props: RadioLinkProps) {
  const p = resolve(props as PartProps);
  const ok = p.sending && p.distance <= p.range;
  const marks = useCanvasTexture(drawMarks, 'marcas-rua-v1', {
    width: 2048,
    height: 110,
    fonts: [`800 40px ${FONT_SANS}`],
  });
  const person = useRef<Group>(null);
  useGlide(along(p.distance), (x) => {
    if (person.current) person.current.position.x = x;
  });
  const start = along(p.distance);
  const full = start - (X0 + 420);
  const rangeX = along(p.range) - (X0 + 420);
  const h = p.antenna * 24;
  // Obstacles close to the receiver, in the order the wave meets them.
  const wall = [p.steel, p.concrete, p.brick];
  const slot = (i: number) => X0 + 900 + wall.slice(0, i).filter(Boolean).length * 330;
  return (
    <Shadowed>
      <Slab
        size={[LENGTH + 200, 60, 1000]}
        position={[X0 + LENGTH / 2, -30, 260]}
        finish="asfalto"
      />
      <Slab
        size={[LENGTH + 200, 84, 1100]}
        position={[X0 + LENGTH / 2, -18, -780]}
        finish="grama"
      />
      <Slab
        size={[LENGTH + 200, 90, 90]}
        position={[X0 + LENGTH / 2, -12, -250]}
        finish="concreto"
      />
      <mesh position={[X0 + LENGTH / 2, 2, 560]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[LENGTH, 340]} />
        <meshStandardMaterial map={marks} transparent roughness={0.9} />
      </mesh>
      {p.street &&
        [X0 + 1500, X0 + 2900, X0 + 4300, X0 + 5600].map((x, i) => (
          <group key={x}>
            <House x={x} color={['#e6d3b0', '#c9d6d2', '#e3c1ab', '#d8d6c8'][i]!} />
            <Plant position={[x + 680, 20, -640]} h={760} />
          </group>
        ))}

      {/* Receiver on its post, with the wire standing out of the box. */}
      <Slab size={[90, 700, 90]} position={[X0 + 420, 350, 0]} finish="concreto" />
      <Slab
        size={[420, 420, 200]}
        position={[X0 + 420, 900, 0]}
        radius={24}
        color="#e9e8e3"
        roughness={0.45}
      />
      <Slab
        size={[300, 220, 8]}
        position={[X0 + 420, 940, 101]}
        radius={4}
        color="#1f6b46"
        roughness={0.5}
      />
      <Slab
        size={[110, 60, 24]}
        position={[X0 + 360, 950, 112]}
        radius={3}
        color="#1b1c1f"
        roughness={0.5}
      />
      <Slab
        size={[70, 70, 34]}
        position={[X0 + 500, 970, 116]}
        radius={4}
        color="#2f62b5"
        roughness={0.5}
      />
      <PilotLed position={[X0 + 420, 760, 108]} on={ok} color="#33e06a" size={26} />
      {h > 0 && (
        <mesh position={[X0 + 420, 1110 + h / 2, 0]}>
          <capsuleGeometry args={[9, h, 8, 16]} />
          <Material preset="pvc" color="#c4231c" />
        </mesh>
      )}
      {p.box && (
        <mesh position={[X0 + 420, 1160, 0]}>
          <boxGeometry args={[620, 1080, 420]} />
          <Material
            preset="steel"
            color="#aab0b6"
            transparent
            opacity={0.42}
            side={DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}
      {p.steel && (
        <group position={[slot(0), 0, 0]}>
          <Slab
            size={[36, 1500, 900]}
            position={[0, 750, 0]}
            color="#5c6b74"
            metalness={0.75}
            roughness={0.42}
          />
          {[-300, -100, 100, 300].map((z) => (
            <Slab
              key={z}
              size={[60, 1500, 24]}
              position={[0, 750, z]}
              color="#4b5961"
              metalness={0.75}
              roughness={0.42}
            />
          ))}
        </group>
      )}
      {p.concrete && (
        <Slab size={[170, 1550, 900]} position={[slot(1), 775, 0]} finish="concreto" />
      )}
      {p.brick && <Slab size={[140, 1400, 900]} position={[slot(2), 700, 0]} finish="tijolo" />}

      <group ref={person}>
        <Person position={[0, 0, 60]} heading={-Math.PI / 2} reach={p.sending ? 0.75 : 0.2} />
      </group>
      {p.sending && (
        <Waves
          from={start - 420}
          reach={Math.max(200, ok ? full : Math.min(full * 0.85, rangeX) - 420)}
          ok={ok}
        />
      )}
      <Sun
        from={[-1600, 5200, 4200]}
        target={[X0 + LENGTH / 2, 300, 0]}
        radius={4200}
        intensity={2.4}
      />
    </Shadowed>
  );
}
