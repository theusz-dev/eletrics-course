/**
 * Self-supporting lattice steel tower of an overhead transmission line, as a
 * 1:100 scale model (1 mm of the model = 10 cm of the real tower). Typical
 * proportions of Brazilian lines, no particular design:
 * - 138 kV: about 30 m, one conductor per phase, strings of 10 glass discs;
 * - 500 kV: about 45 m, bundles of 4 conductors, strings of 26 discs;
 * - ±600 kV DC: a bipole, two poles of 4 conductors on polymer strings.
 * Two phases hang outside the body from the lower arm and the third from a
 * short upper arm; the shield wires (cabos para-raios) run on top.
 */
import { formatNumber } from '../core/format';
import { Anchor } from '../core/view';
import { Material } from '../materials/Material';
import type { PartMeta, PartProps, Vec3 } from '../types';
import { Bundle, crossArm, InsulatorString, Lattice, towerBody, type Segment } from './_grid-kit';

export interface TransmissionTowerProps {
  /** `138`, `500` or `cc` (±600 kV direct current). */
  voltage?: string;
}

interface Design {
  label: string;
  height: number;
  base: number;
  waist: number;
  arm: number;
  discs: number;
  bundle: number;
  kind: 'vidro' | 'polimerico';
  phases: number;
}

const DESIGNS: Record<string, Design> = {
  '138': {
    label: '138 kV',
    height: 240,
    base: 30,
    waist: 8,
    arm: 55,
    discs: 10,
    bundle: 1,
    kind: 'vidro',
    phases: 3,
  },
  '500': {
    label: '500 kV',
    height: 330,
    base: 55,
    waist: 12,
    arm: 120,
    discs: 26,
    bundle: 4,
    kind: 'vidro',
    phases: 3,
  },
  cc: {
    label: '±600 kV em corrente contínua',
    height: 330,
    base: 55,
    waist: 12,
    arm: 120,
    discs: 30,
    bundle: 4,
    kind: 'polimerico',
    phases: 2,
  },
};

const PITCH = 1.46;
const DISC_R = 1.27;

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  const key = String(p.voltage) in DESIGNS ? String(p.voltage) : '500';
  return { key, d: DESIGNS[key]! };
};

export const meta: PartMeta = {
  id: 'transmission-tower',
  label: 'Torre de linha de transmissão',
  category: 'energia',
  summary:
    'Torre autoportante de aço galvanizado, em maquete 1:100, com as cadeias de isoladores, os condutores de cada fase e os cabos para-raios no topo.',
  defaults: { voltage: '500' },
  controls: {
    voltage: {
      kind: 'select',
      label: 'Linha',
      options: [
        { value: '138', label: '138 kV' },
        { value: '500', label: '500 kV' },
        { value: 'cc', label: '±600 kV CC' },
      ],
    },
  },
  annotations: (props) => {
    const { d } = resolve(props);
    return [
      { at: [0, 0, 0], anchor: 'tt-shield', text: 'Cabo para-raios: protege as fases dos raios' },
      {
        at: [0, 0, 0],
        anchor: 'tt-string',
        text: `Cadeia de ${d.discs} isoladores ${d.kind === 'vidro' ? 'de vidro' : 'poliméricos'}`,
      },
      {
        at: [0, 0, 0],
        anchor: 'tt-phase',
        text:
          d.bundle > 1
            ? `Feixe de ${d.bundle} condutores por ${d.phases === 2 ? 'polo' : 'fase'}`
            : 'Um condutor de alumínio com alma de aço por fase',
      },
      { at: [0, 0, 0], anchor: 'tt-body', text: 'Treliça de cantoneiras de aço galvanizado' },
      { at: [0, 0, 0], anchor: 'tt-foot', text: 'Fundação de concreto em cada pé' },
    ];
  },
  describe: (props) => {
    const { d } = resolve(props);
    return `Maquete 1:100 de uma torre de ${d.label}, com cerca de ${formatNumber(Math.round(d.height / 10 + 5), 2)} m de altura real. ${d.phases === 2 ? 'Dois polos' : 'Três fases'}, cada ${d.phases === 2 ? 'polo' : 'uma'} com ${d.bundle === 1 ? 'um condutor' : `um feixe de ${d.bundle} condutores`} pendurado numa cadeia de ${d.discs} isoladores ${d.kind === 'vidro' ? 'de vidro' : 'poliméricos'}, e dois cabos para-raios no topo.`;
  },
  view: [0.9, 0.35, 1],
  ground: 'nenhum',
  stage: { environment: 'externo', background: '#c9dbe8', margin: 1.1 },
};

export default function TransmissionTower(props: TransmissionTowerProps) {
  const { key, d } = resolve(props as PartProps);
  const top = d.height;
  const armY = top * 0.82;
  const upperY = top * 0.95;
  const body: Segment[] = [
    ...towerBody([
      { half: d.base, y: 0 },
      { half: d.base * 0.72, y: top * 0.2 },
      { half: d.base * 0.48, y: top * 0.42 },
      { half: d.waist * 1.6, y: top * 0.64 },
      { half: d.waist, y: armY },
      { half: d.waist, y: top },
    ]),
    ...crossArm(-d.arm, d.arm, armY, d.waist * 1.6, d.waist * 1.2),
    ...(d.phases === 3 ? crossArm(0, d.arm * 0.55, upperY, d.waist * 1.4, d.waist) : []),
    // Peaks of the shield wires.
    [
      [-d.waist, top, 0],
      [-d.arm * 0.45, top + 22, 0],
    ],
    [
      [d.waist, top, 0],
      [d.arm * 0.45, top + 22, 0],
    ],
  ];
  const len = d.discs * PITCH + PITCH * 0.4;
  const hang: Vec3[] =
    d.phases === 3
      ? [
          [-d.arm * 0.92, armY, 0],
          [d.arm * 0.92, armY, 0],
          [d.arm * 0.5, upperY, 0],
        ]
      : [
          [-d.arm * 0.92, armY, 0],
          [d.arm * 0.92, armY, 0],
        ];
  const reach = d.height * 0.9;
  const strut = key === '138' ? 0.7 : 0.9;

  return (
    <group>
      {/* Ground and foundations. */}
      <mesh position={[0, -2, 0]} userData={{ noShadow: true }}>
        <boxGeometry args={[d.base * 4, 4, reach * 2.1]} />
        <Material color="#6f7d52" roughness={0.95} />
      </mesh>
      {[
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([sx, sz], k) => (
        <mesh key={k} position={[sx! * d.base, 1.5, sz! * d.base]}>
          <boxGeometry args={[8, 3, 8]} />
          <Material color="#a9a69e" roughness={0.9} />
        </mesh>
      ))}
      <Anchor name="tt-foot" position={[d.base, 3, d.base]} />
      <Lattice segments={body} radius={strut} />
      <Anchor name="tt-body" position={[d.base * 0.5, top * 0.35, d.base * 0.5]} />
      {hang.map((h, k) => (
        <group key={k}>
          <InsulatorString at={h} discs={d.discs} radius={DISC_R} pitch={PITCH} kind={d.kind} />
          <Bundle
            at={[h[0], h[1] - len - 1.5, h[2]]}
            n={d.bundle}
            spacing={4.6}
            radius={key === '138' ? 0.9 : 0.7}
            reach={reach}
            sag={d.height * 0.12}
          />
        </group>
      ))}
      <Anchor name="tt-string" position={[hang[0]![0], hang[0]![1] - len / 2, 0]} />
      <Anchor name="tt-phase" position={[hang[1]![0], hang[1]![1] - len - 4, 30]} />
      {/* Shield wires. */}
      {[-1, 1].map((s) => (
        <Bundle
          key={s}
          at={[(s * d.arm * 0.45) as number, top + 22, 0]}
          n={1}
          spacing={0}
          radius={0.45}
          reach={reach}
          sag={d.height * 0.1}
        />
      ))}
      <Anchor name="tt-shield" position={[d.arm * 0.45, top + 23, 40]} />
    </group>
  );
}
