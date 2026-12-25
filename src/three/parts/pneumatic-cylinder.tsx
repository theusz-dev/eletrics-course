/**
 * Double-acting pneumatic cylinder, Ø 32 mm bore, in the profile-barrel style
 * of ISO 15552 (square end caps of about 45 mm, Ø 12 mm rod with an M10 thread
 * and nut, G1/8 ports with push-in fittings). No manufacturer's product is
 * copied. Inside: the piston with its two lip seals and the magnet ring the
 * sensors on the barrel slots detect. The rod comes out along +X.
 */
import { ExtrudeGeometry, Path, Shape } from 'three';
import { Anchor, Explode } from '../core/view';
import { emission } from '../fx/glow';
import { Material } from '../materials/Material';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta } from '../types';

export interface PneumaticCylinderProps {
  /** Rod position: 0 retracted, 1 fully out. */
  extended?: number;
  /** Stroke (mm). */
  stroke?: number;
  /** Magnetic sensors on the barrel. */
  sensors?: boolean;
}

const CAP = 45;
const AXIS = CAP / 2;
const BARREL = 38;
const ROD_R = 6;
const BACK_CAP = 22;
const FRONT_CAP = 26;
const PISTON = 18;

const clamp01 = (v: unknown) => Math.min(1, Math.max(0, Number(v) || 0));
const strokeOf = (v: unknown) => Math.min(300, Math.max(25, Number(v) || 100));

function layout(props: PneumaticCylinderProps) {
  const stroke = strokeOf(props.stroke);
  const barrel = stroke + PISTON + 6;
  const x0 = -(BACK_CAP + barrel + FRONT_CAP) / 2;
  const back = x0 + BACK_CAP / 2;
  const tube0 = x0 + BACK_CAP;
  const tube1 = tube0 + barrel;
  const front = tube1 + FRONT_CAP / 2;
  const piston = tube0 + 3 + PISTON / 2 + clamp01(props.extended) * stroke;
  return { stroke, barrel, x0, back, tube0, tube1, front, piston };
}

export const meta: PartMeta = {
  id: 'pneumatic-cylinder',
  label: 'Cilindro pneumático',
  category: 'saidas',
  summary:
    'Cilindro pneumático de dupla ação, Ø 32 mm, com camisa de alumínio, êmbolo com ímã, haste de aço e sensores magnéticos nos rasgos da camisa.',
  defaults: { extended: 0.4, stroke: 100, sensors: true },
  controls: {
    extended: { kind: 'number', label: 'Posição da haste', min: 0, max: 1, step: 0.05 },
    stroke: { kind: 'number', label: 'Curso', min: 25, max: 300, step: 25, unit: 'mm' },
    sensors: { kind: 'toggle', label: 'Sensores magnéticos' },
  },
  annotations: (p) => [
    { at: [0, 0, 0], anchor: 'p-tras', text: 'Pórtico de trás: ar aqui empurra a haste para fora' },
    { at: [0, 0, 0], anchor: 'p-frente', text: 'Pórtico da frente: ar aqui puxa a haste de volta' },
    { at: [0, 0, 0], anchor: 'haste', text: 'Haste de aço cromado com rosca na ponta' },
    ...(p.sensors !== false
      ? [
          {
            at: [0, 0, 0] as [number, number, number],
            anchor: 'sensor',
            text: 'Sensor magnético: o LED acende quando o ímã do êmbolo passa',
          },
        ]
      : []),
    { at: [0, 0, 0], anchor: 'embolo', text: 'Êmbolo com vedações e anel de ímã', exploded: true },
  ],
  explode: true,
  cutaway: true,
  cut: { normal: [0, 0, -1], through: [0, AXIS, 0] },
  describe: (p) => {
    const e = clamp01(p.extended ?? 0.4);
    const where =
      e <= 0.02 ? 'recuada' : e >= 0.98 ? 'toda para fora' : `${Math.round(e * 100)} % para fora`;
    return `Cilindro pneumático de dupla ação, Ø 32 mm e curso de ${strokeOf(p.stroke ?? 100)} mm, com a haste ${where}.`;
  },
  view: [0.55, 0.6, 1.2],
};

function Fitting({ x }: { x: number }) {
  return (
    <group position={[x, CAP, 0]}>
      <mesh position={[0, 3, 0]}>
        <cylinderGeometry args={[4.5, 4.5, 6, 6]} />
        <Material preset="brass" />
      </mesh>
      <mesh position={[0, 9, 0]}>
        <cylinderGeometry args={[4, 4, 6, 20]} />
        <Material preset="absBlack" />
      </mesh>
      <mesh position={[0, 13, 0]}>
        <cylinderGeometry args={[4.2, 4.2, 2, 20]} />
        <Material preset="pbtBlue" />
      </mesh>
    </group>
  );
}

function Sensor({ x, on }: { x: number; on: boolean }) {
  return (
    <group position={[x, AXIS + BARREL / 2 - 2, BARREL / 2 + 1]}>
      <mesh>
        <boxGeometry args={[25, 4.5, 4]} />
        <Material preset="absBlack" />
      </mesh>
      <mesh position={[-8, 2.3, 0]}>
        <boxGeometry args={[3, 0.6, 2.5]} />
        <Material
          color={on ? '#ffb21f' : '#5a4a2a'}
          roughness={0.3}
          {...emission('#ff9d00', on ? 1.2 : 0)}
        />
      </mesh>
      <mesh position={[14, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[1.6, 1.6, 6, 12]} />
        <Material preset="rubber" />
      </mesh>
    </group>
  );
}

export default function PneumaticCylinder(props: PneumaticCylinderProps) {
  const p = { ...meta.defaults, ...props } as Required<PneumaticCylinderProps>;
  const l = layout(p);
  const out = clamp01(p.extended);
  const rodLength = l.tube1 + FRONT_CAP + 22 + out * l.stroke - l.piston;
  const rodCenter = l.piston + rodLength / 2;
  const tip = l.piston + rodLength;
  const nearBack = out <= 0.02;
  const nearFront = out >= 0.98;
  // Hollow profile: a rounded square with the Ø 32 mm bore, along X.
  const barrel = useDisposable(() => {
    const h = BARREL / 2;
    const r = 4;
    const shape = new Shape();
    shape.moveTo(-h + r, -h);
    shape.lineTo(h - r, -h);
    shape.quadraticCurveTo(h, -h, h, -h + r);
    shape.lineTo(h, h - r);
    shape.quadraticCurveTo(h, h, h - r, h);
    shape.lineTo(-h + r, h);
    shape.quadraticCurveTo(-h, h, -h, h - r);
    shape.lineTo(-h, -h + r);
    shape.quadraticCurveTo(-h, -h, -h + r, -h);
    const bore = new Path();
    bore.absarc(0, 0, 16, 0, Math.PI * 2, true);
    shape.holes.push(bore);
    const g = new ExtrudeGeometry(shape, {
      depth: l.barrel,
      bevelEnabled: false,
      curveSegments: 24,
    });
    g.rotateY(Math.PI / 2);
    g.translate(l.tube0, AXIS, 0);
    return g;
  }, [l.barrel, l.tube0]);

  return (
    <group>
      {/* Barrel: aluminium profile with the sensor slots. */}
      <mesh geometry={barrel}>
        <Material preset="brushedAluminum" clip cutColor="#b8bec4" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          position={[(l.tube0 + l.tube1) / 2, AXIS + s * (BARREL / 2 - 6), BARREL / 2 + 0.05]}
        >
          <boxGeometry args={[l.barrel, 3, 0.4]} />
          <Material color="#6e757c" roughness={0.5} metalness={0.6} clip />
        </mesh>
      ))}
      {/* End caps. */}
      <Explode offset={[-30, 0, 0]}>
        <mesh position={[l.back, AXIS, 0]}>
          <boxGeometry args={[BACK_CAP, CAP, CAP]} />
          <Material preset="aluminum" clip />
        </mesh>
        <Fitting x={l.back} />
        <Anchor name="p-tras" position={[l.back, CAP + 14, 0]} />
      </Explode>
      <Explode offset={[40, 0, 0]}>
        <mesh position={[l.front, AXIS, 0]}>
          <boxGeometry args={[FRONT_CAP, CAP, CAP]} />
          <Material preset="aluminum" clip />
        </mesh>
        <mesh position={[l.tube1 + FRONT_CAP + 1.5, AXIS, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[10, 10, 3, 32]} />
          <Material preset="aluminum" />
        </mesh>
        <Fitting x={l.front} />
        <Anchor name="p-frente" position={[l.front, CAP + 14, 0]} />
      </Explode>
      {/* Tie bolts at the corners of the caps. */}
      {[-1, 1].flatMap((a) =>
        [-1, 1].map((b) => (
          <group key={`${a}${b}`}>
            {[l.back - BACK_CAP / 2 - 0.5, l.front + FRONT_CAP / 2 + 0.5].map((x) => (
              <mesh key={x} position={[x, AXIS + a * 16, b * 16]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[2.6, 2.6, 1.5, 6]} />
                <Material preset="steel" />
              </mesh>
            ))}
          </group>
        )),
      )}
      {/* Piston and rod move together. */}
      <Explode offset={[0, 55, 0]} delay={0.1}>
        <group>
          <mesh position={[l.piston, AXIS, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[15.6, 15.6, PISTON - 8, 32]} />
            <Material preset="aluminum" />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh
              key={s}
              position={[l.piston + s * (PISTON / 2 - 2), AXIS, 0]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <cylinderGeometry args={[16, 16, 4, 32]} />
              <Material preset="rubber" color="#1d3a7a" />
            </mesh>
          ))}
          <mesh position={[l.piston, AXIS, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[15.8, 15.8, 3, 32]} />
            <Material preset="ferrite" color="#3b6b3a" />
          </mesh>
          <Anchor name="embolo" position={[l.piston, AXIS + 18, 0]} />
          <mesh position={[rodCenter, AXIS, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[ROD_R, ROD_R, rodLength, 28]} />
            <Material preset="chrome" />
          </mesh>
          <mesh position={[tip + 7, AXIS, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[5, 5, 14, 20]} />
            <Material preset="steel" roughness={0.55} />
          </mesh>
          <mesh position={[tip + 3, AXIS, 0]} rotation={[0, Math.PI / 2, 0]}>
            <cylinderGeometry args={[9, 9, 6, 6]} />
            <Material preset="zinc" />
          </mesh>
          <Anchor name="haste" position={[tip - 10, AXIS + 8, 0]} />
        </group>
      </Explode>
      {p.sensors && (
        <>
          <Sensor x={l.tube0 + 14} on={nearBack} />
          <Sensor x={l.tube1 - 14} on={nearFront} />
          <Anchor name="sensor" position={[l.tube1 - 14, AXIS + BARREL / 2 + 2, BARREL / 2 + 2]} />
        </>
      )}
    </group>
  );
}
