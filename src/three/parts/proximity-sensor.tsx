/**
 * Three-wire 24 V sensors: inductive and capacitive in an M18 threaded barrel
 * (Ø 18 mm, about 60 mm long), and a diffuse optical one in a small
 * rectangular body. Cable with brown (+), blue (0 V) and black (output)
 * conductors. Sizes from typical catalogues (IEC 60947-5-2).
 * The sensing face looks to +Z; the part rests on y = 0.
 */
import { Anchor } from '../core/view';
import { Material } from '../materials/Material';
import { Wire } from '../shapes/Wire';
import type { PartMeta, Vec3 } from '../types';

type Kind = 'indutivo' | 'capacitivo' | 'optico';

export interface ProximitySensorProps {
  kind?: Kind;
  detecting?: boolean;
}

const TEXT: Record<Kind, { face: string; note: string; color: string }> = {
  indutivo: {
    face: 'Face azul: bobina que percebe metal a poucos milímetros',
    note: 'indutivo',
    color: '#1f56c6',
  },
  capacitivo: {
    face: 'Face plástica: campo elétrico percebe metal, papelão, água',
    note: 'capacitivo',
    color: '#e8e6df',
  },
  optico: {
    face: 'Lentes: emissor e receptor de luz',
    note: 'óptico difuso',
    color: '#7a1f24',
  },
};

const kindOf = (v: unknown): Kind => (v === 'capacitivo' || v === 'optico' ? v : 'indutivo');

export const meta: PartMeta = {
  id: 'proximity-sensor',
  label: 'Sensor de proximidade',
  category: 'sensores',
  summary:
    'Sensor de três fios para 24 V, indutivo, capacitivo ou óptico, com cabo marrom, azul e preto e LED de indicação.',
  defaults: { kind: 'indutivo', detecting: false },
  controls: {
    kind: {
      kind: 'select',
      label: 'Princípio',
      options: [
        { value: 'indutivo', label: 'Indutivo' },
        { value: 'capacitivo', label: 'Capacitivo' },
        { value: 'optico', label: 'Óptico' },
      ],
    },
    detecting: { kind: 'toggle', label: 'Detectando' },
  },
  annotations: (p) => [
    { at: [0, 18, 31], text: TEXT[kindOf(p.kind)].face },
    { at: [0, 22, -18], text: 'LED: acende quando detecta' },
    { at: [0, 0, 0], text: 'Marrom (+), azul (0 V), preto (saída)', anchor: 'fios' },
  ],
  describe: (p) =>
    `Sensor ${TEXT[kindOf(p.kind)].note} de três fios, ${p.detecting ? 'detectando, com o LED aceso' : 'sem detectar, com o LED apagado'}.`,
  view: [1.3, 0.8, 0.9],
};

const AXIS_Y = 12;
const CONDUCTORS: { x: number; color: string }[] = [
  { x: -8, color: '#6b3f22' },
  { x: 0, color: '#1b4fb8' },
  { x: 8, color: '#161616' },
];

export default function ProximitySensor(props: ProximitySensorProps) {
  const p = { ...meta.defaults, ...props } as Required<ProximitySensorProps>;
  const kind = kindOf(p.kind);
  const face = TEXT[kind].color;
  const cylinder = (
    r: number,
    length: number,
    z: number,
    material: React.ReactNode,
    y = AXIS_Y,
    segments = 40,
  ) => (
    <mesh position={[0, y, z]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[r, r, length, segments]} />
      {material}
    </mesh>
  );
  const jacket: Vec3[] = [
    [0, AXIS_Y, -30],
    [0, 3, -44],
    [0, 3, -58],
  ];

  return (
    <group>
      {kind === 'optico' ? (
        <>
          <mesh position={[0, 16, 4]}>
            <boxGeometry args={[14, 32, 48]} />
            <Material preset="absDark" />
          </mesh>
          {[22, 10].map((y) => (
            <group key={y}>
              {cylinder(4.5, 2, 29, <Material color={face} roughness={0.08} metalness={0.3} />, y)}
            </group>
          ))}
        </>
      ) : (
        <>
          {cylinder(8.4, 54, -2, <Material preset="nickel" />)}
          {Array.from({ length: 22 }, (_, k) => (
            <mesh key={k} position={[0, AXIS_Y, -18 + k * 1.8]}>
              <torusGeometry args={[8.6, 0.45, 8, 40]} />
              <Material preset="nickel" />
            </mesh>
          ))}
          {[6, 16].map((z) => (
            <group key={z}>
              {cylinder(12, 4, z, <Material preset="nickel" roughness={0.45} />, AXIS_Y, 6)}
            </group>
          ))}
          {cylinder(7.6, 6, 27, <Material color={face} roughness={0.35} />)}
          {cylinder(7.8, 5, -31, <Material preset="absBlack" />)}
        </>
      )}
      {/* Status LED. */}
      <mesh position={[0, kind === 'optico' ? 32.6 : AXIS_Y + 8.6, -18]}>
        <sphereGeometry args={[2.2, 16, 12]} />
        <Material
          color={p.detecting ? '#ffb21f' : '#5a4a2a'}
          emissive={p.detecting ? '#ff9d00' : '#000000'}
          emissiveIntensity={p.detecting ? 1.6 : 0}
          roughness={0.3}
        />
      </mesh>
      <Wire points={jacket} radius={2.6} smooth material={{ preset: 'rubber' }} />
      <Anchor name="fios" position={[0, 4, -74]} />
      {CONDUCTORS.map(({ x, color }) => (
        <group key={x}>
          <Wire
            points={[
              [0, 3, -57],
              [x, 1.2, -68],
              [x, 1.2, -82],
            ]}
            radius={1.1}
            material={{ color, roughness: 0.45 }}
          />
          <Wire
            points={[
              [x, 1.2, -82],
              [x, 1.2, -88],
            ]}
            radius={0.55}
            material={{ preset: 'copper' }}
          />
        </group>
      ))}
    </group>
  );
}
