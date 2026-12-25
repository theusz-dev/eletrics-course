/**
 * Lesson 21.6: a lot seen from above, a camera on a post by the house, the
 * wedge of ground it covers and a person at a chosen distance.
 */
import { DoubleSide } from 'three';
import { Material } from '../materials/Material';
import { formatNumber } from '../core/format';
import type { PartMeta, PartProps, Vec3 } from '../types';
import { Person, Shadowed, Slab, Sun } from './_scene-kit';

export interface CameraYardProps {
  /** Horizontal angle of view (degrees). */
  angle?: number;
  /** Distance of the person from the camera (m). */
  distance?: number;
}

/** 1 m of the lot is 500 mm in the model, so that 20 m fit on the table. */
const M = 500;
const CAMERA_Z = -5200;
const CAMERA: Vec3 = [0, 1500, CAMERA_Z];

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    angle: Math.min(120, Math.max(20, Number(p.angle) || 90)),
    distance: Math.min(20, Math.max(2, Number(p.distance) || 5)),
  };
};

export const meta: PartMeta = {
  id: 'scene-camera-yard',
  label: 'Câmera no terreno',
  category: 'cenas',
  summary: 'Terreno com uma câmera num poste, o campo de visão no chão e uma pessoa à distância.',
  defaults: { angle: 90, distance: 5 },
  controls: {
    angle: { kind: 'number', label: 'Ângulo da lente', min: 30, max: 110, step: 1 },
    distance: { kind: 'number', label: 'Distância (m)', min: 2, max: 20, step: 1 },
  },
  annotations: [
    { at: CAMERA, text: 'Câmera' },
    { at: [0, 30, CAMERA_Z + 2500], text: 'Campo de visão no chão' },
  ],
  describe: (props) => {
    const p = resolve(props);
    return `Câmera com ângulo de ${formatNumber(p.angle)}° e uma pessoa a ${formatNumber(p.distance)} m.`;
  },
  view: [0.55, 0.75, 1],
  stage: { environment: 'externo', surface: false, margin: 0.75 },
};

export default function SceneCameraYard(props: PartProps) {
  const { angle, distance } = resolve(props);
  const rad = (angle * Math.PI) / 180;
  const reach = Math.max(distance + 1.5, 7) * M;
  return (
    <group>
      <Sun from={[5000, 9000, 4000]} radius={7500} intensity={2} />
      <Shadowed>
        <Slab size={[12000, 80, 12400]} position={[0, -40, 200]} finish="concreto" />
        <Slab size={[5000, 1800, 500]} position={[0, 900, CAMERA_Z - 400]} finish="reboco" />
        <mesh position={[0, 750, CAMERA_Z]}>
          <cylinderGeometry args={[35, 35, 1500, 16]} />
          <Material preset="steel" />
        </mesh>
        <Slab size={[260, 220, 380]} position={CAMERA} color="#eeece6" roughness={0.45} />
        <mesh position={[0, 1500, CAMERA_Z + 210]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[70, 80, 60, 24]} />
          <Material preset="absBlack" />
        </mesh>
        <group position={[0, 0, CAMERA_Z + distance * M]} scale={M / 1000}>
          <Person />
        </group>
      </Shadowed>
      {/* The wedge starts at +z (theta 0 is −y of the ring before it lies down). */}
      <mesh position={[0, 6, CAMERA_Z]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[reach, 48, -Math.PI / 2 - rad / 2, rad]} />
        <meshBasicMaterial color="#2f80ed" transparent opacity={0.3} side={DoubleSide} />
      </mesh>
    </group>
  );
}
