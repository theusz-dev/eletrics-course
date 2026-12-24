/**
 * Two-phase stepper reduced to its idea (lesson 8.5): four poles, coil A on
 * the left and right ones, coil B on the top and bottom ones, and a bar
 * magnet as the rotor. A pole with current shows the polarity it presents to
 * the rotor (red N, blue S). The real motor is the kit's `stepper-motor`.
 */
import { useRef } from 'react';
import { Shape, type Group } from 'three';
import { formatNumber } from '../core/format';
import { Material } from '../materials/Material';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta, PartProps } from '../types';
import { extrudeAlongZ } from './_em-geometry';
import { useSmooth } from './_em-kit';
import { Tag } from './_lesson-scene-kit';
import { Stator, ToothCoil, type StatorSize } from './_stator-kit';

export interface StepperModelProps {
  /** Current in each coil: −1, 0 or 1. */
  a?: number;
  b?: number;
  /** Direction of the rotor's north pole (degrees, unwrapped). */
  rotor?: number;
}

const SIZE: StatorSize = {
  teeth: 4,
  first: 0,
  bore: 40,
  slot: 74,
  outer: 90,
  tooth: 20,
  shoe: 34,
  depth: 36,
};
const H = 104;
const DEG = Math.PI / 180;
const NORTH = '#d02c22';
const SOUTH = '#2560d6';

/** A positive current makes the pole at 0° (A) or 90° (B) a south face. */
const POLES = [
  { angle: 0, coil: 'A', sign: 1 },
  { angle: 90, coil: 'B', sign: 1 },
  { angle: 180, coil: 'A', sign: -1 },
  { angle: 270, coil: 'B', sign: -1 },
] as const;

const read = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return { A: Number(p.a) || 0, B: Number(p.b) || 0, rotor: Number(p.rotor) || 0 };
};

const level = (label: string) => ({
  kind: 'select' as const,
  label,
  options: [
    { value: 1, label: 'Corrente positiva' },
    { value: 0, label: 'Desligada' },
    { value: -1, label: 'Corrente negativa' },
  ],
});

export const meta: PartMeta = {
  id: 'stepper-model',
  label: 'Motor de passo simplificado',
  category: 'magnetismo',
  summary:
    'Modelo didático de motor de passo: quatro polos com duas bobinas e um ímã no lugar do rotor, que se alinha com os polos ligados.',
  defaults: { a: 1, b: 0, rotor: 0 },
  controls: {
    a: level('Bobina A'),
    b: level('Bobina B'),
    rotor: { kind: 'number', label: 'Ângulo do rotor', min: 0, max: 360, step: 45, unit: '°' },
  },
  annotations: [
    { at: [62, H + 16, 20], text: 'Bobina A: os dois polos da horizontal, em série' },
    { at: [16, H + 62, 20], text: 'Bobina B: os dois polos da vertical, em série' },
    { at: [0, H, 24], text: 'Rotor: um ímã que se alinha com o campo' },
  ],
  describe: (props) => {
    const p = read(props);
    const coil = (v: number, name: string) =>
      `bobina ${name} ${v === 0 ? 'desligada' : `com corrente ${v > 0 ? 'positiva' : 'negativa'}`}`;
    return `Motor de passo simplificado: ${coil(p.A, 'A')}, ${coil(p.B, 'B')}. O norte do ímã do rotor aponta para ${formatNumber(((p.rotor % 360) + 360) % 360)}°.`;
  },
  view: [0.34, 0.24, 1.3],
  stage: { margin: 1.08 },
};

/** Half of the bar magnet, with a rounded end towards +X. */
function halfMagnet(): Shape {
  const r = 36;
  const half = 12;
  const a = Math.asin(half / r);
  const s = new Shape();
  s.moveTo(0, -half);
  s.lineTo(Math.cos(a) * r, -half);
  s.absarc(0, 0, r, -a, a, false);
  s.lineTo(0, half);
  s.closePath();
  return s;
}

export default function StepperModel(props: StepperModelProps) {
  const p = read(props as PartProps);
  const rotor = useRef<Group>(null);
  useSmooth(
    [p.rotor],
    ([deg]) => {
      if (rotor.current) rotor.current.rotation.z = deg! * DEG;
    },
    11,
  );
  const half = useDisposable(
    () => extrudeAlongZ(halfMagnet(), SIZE.depth, 1.2, { curveSegments: 24 }),
    [],
  );

  return (
    <group position={[0, H, 0]}>
      <Stator size={SIZE} height={H} />
      {POLES.map((pole) => {
        const i = p[pole.coil];
        const face = i === 0 ? null : i * pole.sign > 0 ? 'S' : 'N';
        const color = face === 'N' ? NORTH : SOUTH;
        const c = Math.cos(pole.angle * DEG);
        const s = Math.sin(pole.angle * DEG);
        return (
          <group key={pole.angle}>
            <ToothCoil size={SIZE} angle={pole.angle} color="#ff7a1a" level={face ? 0.9 : 0} />
            {/* Painted front of the pole shoe: its polarity. */}
            {face && (
              <mesh
                position={[c * (SIZE.bore + 3.4), s * (SIZE.bore + 3.4), SIZE.depth / 2 + 1]}
                rotation={[0, 0, pole.angle * DEG]}
              >
                <boxGeometry args={[5.6, 31, 2]} />
                <Material color={color} roughness={0.4} emissive={color} emissiveIntensity={0.45} />
              </mesh>
            )}
            {face && (
              <Tag
                text={face}
                width={10}
                height={10}
                color="#ffffff"
                background={color}
                position={[c * 82 - s * 17, s * 82 + c * 17, SIZE.depth / 2 + 0.9]}
              />
            )}
            <Tag
              text={pole.coil}
              width={11}
              height={11}
              color="#ffffff"
              background="#2b2d31"
              position={[c * 82, s * 82, SIZE.depth / 2 + 0.8]}
            />
          </group>
        );
      })}

      <group ref={rotor}>
        <mesh geometry={half} castShadow>
          <Material color={NORTH} roughness={0.36} clearcoat={0.4} />
        </mesh>
        <mesh geometry={half} rotation={[0, 0, Math.PI]} castShadow>
          <Material color={SOUTH} roughness={0.36} clearcoat={0.4} />
        </mesh>
        <Tag
          text="N"
          width={13}
          height={15}
          color="#fff"
          position={[22, 0, SIZE.depth / 2 + 0.5]}
        />
        <Tag
          text="S"
          width={13}
          height={15}
          color="#fff"
          position={[-22, 0, SIZE.depth / 2 + 0.5]}
        />
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[6, 6, SIZE.depth + 34, 32]} />
          <Material preset="steel" />
        </mesh>
      </group>
    </group>
  );
}
