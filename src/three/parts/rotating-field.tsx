/**
 * The rotating field of a three-phase stator (lesson 8.3): six teeth, one
 * pair of coils for each phase on the axes 90°, 210° and 330°, a squirrel
 * cage rotor and the fields drawn as arrows in front of it: a thin one for
 * each phase and a thick one for their sum. Fields come from the lesson's
 * maths; the model only draws them. Teaching model, no standard frame.
 */
import { CylinderGeometry, type BufferGeometry } from 'three';
import { formatNumber } from '../core/format';
import { Material } from '../materials/Material';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta, PartProps } from '../types';
import { merge } from './_power-shared';
import { Arrow, Tag } from './_lesson-scene-kit';
import { Stator, ToothCoil, type StatorSize } from './_stator-kit';

export interface RotatingFieldProps {
  /** Current of each phase, −1 to 1. */
  i1?: number;
  i2?: number;
  i3?: number;
  /** Rotor angle (degrees, counterclockwise). */
  rotor?: number;
}

const SIZE: StatorSize = {
  teeth: 6,
  first: 30,
  bore: 44,
  slot: 74,
  outer: 90,
  tooth: 17,
  shoe: 32,
  depth: 40,
};
const H = 104;
const ROTOR_R = 41;
const ROTOR_L = 46;
const FRONT = ROTOR_L / 2 + 13;
const SCALE = 25;
const BARS = 18;
const DEG = Math.PI / 180;

const PHASES = [
  { name: 'L1', axis: 90, color: '#c2571a' },
  { name: 'L2', axis: 210, color: '#2563d8' },
  { name: 'L3', axis: 330, color: '#15803d' },
] as const;

const read = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  const c = (v: unknown) => Math.max(-1, Math.min(1, Number(v) || 0));
  return { i: [c(p.i1), c(p.i2), c(p.i3)] as const, rotor: Number(p.rotor) || 0 };
};

const sum = (i: readonly number[]) => {
  let x = 0;
  let y = 0;
  PHASES.forEach((p, k) => {
    x += i[k]! * Math.cos(p.axis * DEG);
    y += i[k]! * Math.sin(p.axis * DEG);
  });
  return { x, y };
};

const current = (label: string) => ({
  kind: 'number' as const,
  label: `Corrente em ${label}`,
  min: -1,
  max: 1,
  step: 0.05,
});

export const meta: PartMeta = {
  id: 'rotating-field',
  label: 'Estator com campo girante',
  category: 'magnetismo',
  summary:
    'Estator aberto com as bobinas das três fases, rotor gaiola de esquilo e setas com o campo de cada fase e a soma dos três.',
  defaults: { i1: 0.87, i2: 0, i3: -0.87, rotor: 0 },
  controls: {
    i1: current('L1'),
    i2: current('L2'),
    i3: current('L3'),
    rotor: { kind: 'number', label: 'Ângulo do rotor', min: 0, max: 360, step: 1, unit: '°' },
  },
  annotations: [
    { at: [0, H + 62, 22], text: 'Bobina da fase L1 (a outra metade fica do lado oposto)' },
    { at: [-78, H + 32, 18], text: 'Núcleo de chapas de aço' },
    { at: [ROTOR_R * 0.7, H - ROTOR_R * 0.7, ROTOR_L / 2], text: 'Rotor gaiola de esquilo' },
    { at: [0, H, FRONT], text: 'Seta grossa: soma dos três campos' },
  ],
  describe: (props) => {
    const p = read(props);
    const f = sum(p.i);
    const size = Math.hypot(f.x, f.y);
    const dir = (Math.atan2(f.y, f.x) / DEG + 360) % 360;
    return `Estator com três pares de bobinas, L1 na vertical, e um rotor gaiola de esquilo. ${size < 0.02 ? 'O campo resultante está zerado.' : `O campo resultante tem ${formatNumber(size)} vez o de uma fase e aponta para ${formatNumber(Math.round(dir))}°.`}`;
  },
  view: [0.34, 0.24, 1.3],
  stage: { margin: 1.08 },
};

function rotorBars(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  for (let k = 0; k < BARS; k++) {
    const a = (k / BARS) * Math.PI * 2;
    parts.push(
      new CylinderGeometry(2.6, 2.6, ROTOR_L + 6, 14)
        .rotateX(Math.PI / 2)
        .rotateY(0.1)
        .translate(ROTOR_R - 2.4, 0, 0)
        .rotateZ(a),
    );
  }
  return merge(parts);
}

export default function RotatingField(props: RotatingFieldProps) {
  const p = read(props as PartProps);
  const bars = useDisposable(() => rotorBars(), []);
  const f = sum(p.i);

  return (
    <group position={[0, H, 0]}>
      <Stator size={SIZE} height={H} />
      {PHASES.map((phase, k) =>
        [0, 180].map((flip) => (
          <ToothCoil
            key={`${phase.name}${flip}`}
            size={SIZE}
            angle={phase.axis + flip}
            color={phase.color}
            level={Math.abs(p.i[k]!)}
          />
        )),
      )}
      {PHASES.map((phase) => (
        <Tag
          key={phase.name}
          text={phase.name}
          width={16}
          height={11}
          color="#ffffff"
          background={phase.color}
          position={[
            Math.cos(phase.axis * DEG) * 82,
            Math.sin(phase.axis * DEG) * 82,
            SIZE.depth / 2 + 0.8,
          ]}
        />
      ))}

      {/* Squirrel cage rotor. */}
      <group rotation={[0, 0, p.rotor * DEG]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[ROTOR_R - 1, ROTOR_R - 1, ROTOR_L, 72]} />
          <Material preset="siliconSteel" color="#6f757c" />
        </mesh>
        <mesh geometry={bars}>
          <Material preset="aluminum" />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0, 0, s * (ROTOR_L / 2 + 3)]}>
            <torusGeometry args={[ROTOR_R - 5, 4, 16, 72]} />
            <Material preset="aluminum" roughness={0.3} />
          </mesh>
        ))}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[7, 7, ROTOR_L + 40, 32]} />
          <Material preset="steel" />
        </mesh>
        {/* A paint mark shows the rotor turning. */}
        <mesh position={[ROTOR_R - 16, 0, ROTOR_L / 2 + 0.4]}>
          <circleGeometry args={[4, 24]} />
          <Material color="#f2c230" roughness={0.5} />
        </mesh>
      </group>

      {/* Fields, in front of the rotor. */}
      <group position={[0, 0, FRONT + 8]}>
        {PHASES.map((phase, k) => (
          <Arrow
            key={phase.name}
            to={[
              p.i[k]! * Math.cos(phase.axis * DEG) * SCALE,
              p.i[k]! * Math.sin(phase.axis * DEG) * SCALE,
              0,
            ]}
            radius={1.4}
            color={phase.color}
            glow={0.35}
          />
        ))}
        <group position={[0, 0, 6]}>
          <Arrow to={[f.x * SCALE, f.y * SCALE, 0]} radius={2.9} color="#f0b400" glow={0.45} />
          <mesh>
            <sphereGeometry args={[4.4, 28, 18]} />
            <Material color="#f0b400" roughness={0.35} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
