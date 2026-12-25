/**
 * Incremental rotary encoder of the common industrial size: Ø 58 mm body,
 * Ø 10 mm solid shaft on a clamping flange, radial M12 connector. No
 * manufacturer's product is copied. Inside: the slotted disc on the shaft,
 * the LED on one side and the photodetectors of channels A and B on the
 * other. Shaft along +Z.
 */
import { useRef } from 'react';
import type { Group } from 'three';
import { useFrame } from '@react-three/fiber';
import { Anchor, Explode } from '../core/view';
import { emission } from '../fx/glow';
import { Material } from '../materials/Material';
import type { PartMeta } from '../types';

export interface IncrementalEncoderProps {
  /** Shaft speed (rpm) of the animation; 0 stops it. */
  rpm?: number;
  /** Slots drawn on the disc (the real disc has hundreds). */
  slots?: number;
}

const R = 29;
const AXIS = R + 1;
const BODY_D = 42;

export const meta: PartMeta = {
  id: 'incremental-encoder',
  label: 'Encoder incremental',
  category: 'sensores',
  summary:
    'Encoder incremental industrial de Ø 58 mm, com eixo de 10 mm, conector M12 e, por dentro, o disco com fendas entre o LED e os fotodetectores dos canais A e B.',
  defaults: { rpm: 30, slots: 60 },
  controls: {
    rpm: { kind: 'number', label: 'Rotação (animação)', min: 0, max: 120, step: 5, unit: 'rpm' },
    slots: { kind: 'number', label: 'Fendas desenhadas', min: 12, max: 120, step: 4 },
  },
  annotations: [
    {
      at: [0, AXIS, BODY_D / 2 + 20],
      text: 'Eixo: acoplado ao rolo da esteira por um acoplamento flexível',
    },
    { at: [0, 0, 0], anchor: 'conector', text: 'Conector M12: 24 V, 0 V, canais A, B e Z' },
    { at: [0, 0, 0], anchor: 'flange', text: 'Flange de fixação' },
    {
      at: [0, 0, 0],
      anchor: 'disco',
      text: 'Disco com fendas: cada fenda vira um pulso',
      exploded: true,
    },
    {
      at: [0, 0, 0],
      anchor: 'optica',
      text: 'LED de um lado, fotodetectores A e B do outro',
      exploded: true,
    },
  ],
  explode: true,
  cutaway: true,
  cut: { normal: [-1, 0, 0], through: [0, AXIS, 0] },
  animated: (p) => Number(p.rpm ?? 30) > 0,
  describe: (p) =>
    `Encoder incremental de Ø 58 mm${Number(p.rpm ?? 30) > 0 ? `, girando a ${Number(p.rpm ?? 30)} rpm` : ', parado'}.`,
  view: [0.9, 0.7, 1],
};

export default function IncrementalEncoder(props: IncrementalEncoderProps) {
  const p = { ...meta.defaults, ...props } as Required<IncrementalEncoderProps>;
  const disc = useRef<Group>(null);
  const shaft = useRef<Group>(null);
  const rpm = Math.max(0, Number(p.rpm) || 0);
  const slots = Math.round(Math.min(120, Math.max(12, Number(p.slots) || 60)));

  useFrame((_, dt) => {
    const turn = ((rpm / 60) * Math.PI * 2 * Math.min(dt, 0.1)) % (Math.PI * 2);
    if (disc.current) disc.current.rotation.z += turn;
    if (shaft.current) shaft.current.rotation.z += turn;
  });

  return (
    <group>
      {/* Body (rear cover) and front flange. */}
      <Explode offset={[0, 0, -35]}>
        <mesh position={[0, AXIS, -BODY_D / 2 + 8]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[R, R, BODY_D - 16, 64]} />
          <Material preset="brushedAluminum" clip cutColor="#aab1b7" />
        </mesh>
        <mesh position={[0, AXIS, -BODY_D / 2 - 1]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[R - 1, R - 1, 2, 64]} />
          <Material preset="absBlack" clip />
        </mesh>
        {/* Radial M12 connector. */}
        <group position={[0, AXIS + R + 5, -BODY_D / 2 + 6]}>
          <mesh>
            <cylinderGeometry args={[7, 7, 10, 24]} />
            <Material preset="nickel" />
          </mesh>
          <mesh position={[0, 7, 0]}>
            <cylinderGeometry args={[6, 6, 4, 6]} />
            <Material preset="nickel" />
          </mesh>
          <Anchor name="conector" position={[0, 10, 0]} />
        </group>
      </Explode>
      <mesh position={[0, AXIS, BODY_D / 2 - 4]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[R, R, 8, 64]} />
        <Material preset="aluminum" clip />
      </mesh>
      <mesh position={[0, AXIS, BODY_D / 2 + 1]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[18, 18, 3, 48]} />
        <Material preset="aluminum" clip />
      </mesh>
      <Anchor name="flange" position={[R - 4, AXIS + R - 6, BODY_D / 2]} />
      {/* Shaft with a flat. */}
      <group ref={shaft} position={[0, AXIS, 0]}>
        <mesh position={[0, 0, BODY_D / 2 + 10]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[5, 5, 22, 24]} />
          <Material preset="steel" />
        </mesh>
        <mesh position={[0, 4.6, BODY_D / 2 + 15]}>
          <boxGeometry args={[7, 1, 10]} />
          <Material preset="steel" roughness={0.6} />
        </mesh>
      </group>
      {/* Slotted disc and optics. */}
      <Explode offset={[0, 55, 0]} delay={0.1}>
        <group position={[0, AXIS, 4]}>
          <group ref={disc}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[24, 24, 0.6, 64]} />
              <Material preset="glass" color="#c7d6e0" />
            </mesh>
            {Array.from({ length: slots }, (_, i) => {
              const a = (i / slots) * Math.PI * 2;
              return (
                <mesh
                  key={i}
                  position={[Math.cos(a) * 21, Math.sin(a) * 21, 0.35]}
                  rotation={[0, 0, a]}
                >
                  <boxGeometry args={[4, ((Math.PI * 2 * 21) / slots) * 0.5, 0.1]} />
                  <Material color="#1b1d20" roughness={0.6} />
                </mesh>
              );
            })}
          </group>
          <Anchor name="disco" position={[0, 26, 0]} />
        </group>
      </Explode>
      <Explode offset={[0, 0, 30]} delay={0.15}>
        <group position={[0, AXIS + 21, 4]}>
          <mesh position={[0, 0, 3]}>
            <boxGeometry args={[6, 8, 2]} />
            <Material preset="absDark" />
          </mesh>
          <mesh position={[0, 0, 4.3]}>
            <sphereGeometry args={[1.4, 12, 8]} />
            <Material color="#ff5a3a" roughness={0.3} {...emission('#ff3a1a', 0.8)} />
          </mesh>
          <mesh position={[0, 0, -3]}>
            <boxGeometry args={[8, 8, 2]} />
            <Material preset="epoxyBlack" />
          </mesh>
          <Anchor name="optica" position={[0, 6, 0]} />
        </group>
      </Explode>
    </group>
  );
}
