/**
 * Lesson 36.1: the whole path of the energy as a tabletop map, out of scale:
 * the hydro plant with its step-up substation, the transmission line on
 * lattice towers, the step-down substation near the city, the distribution
 * line along a street with a pole transformer, and the houses. The plant is
 * only the starting point; how it generates is in the module on wind and
 * hydro power.
 */
import { Anchor } from '../core/view';
import { Material } from '../materials/Material';
import { Wire } from '../shapes/Wire';
import type { PartMeta, Vec3 } from '../types';
import { crossArm, Lattice, towerBody, type Segment } from './_grid-kit';

const TOWERS = [-560, -330, -100, 130];
const TOWER_H = 150;
const ARM = 34;
const POLES = [430, 540, 650, 760];

export const meta: PartMeta = {
  id: 'power-grid-map',
  label: 'Mapa do caminho da energia',
  category: 'cenas',
  summary:
    'Maquete fora de escala do caminho da energia: usina, subestação elevadora, linha de transmissão, subestação abaixadora, rede de distribuição e casas.',
  defaults: {},
  annotations: [
    { at: [0, 0, 0], anchor: 'gm-plant', text: '1. Usina: gera em 13,8 kV' },
    { at: [0, 0, 0], anchor: 'gm-up', text: '2. Subestação elevadora: sobe para 500 kV' },
    { at: [0, 0, 0], anchor: 'gm-line', text: '3. Linha de transmissão: centenas de km' },
    { at: [0, 0, 0], anchor: 'gm-down', text: '4. Subestação abaixadora: 138 kV e 13,8 kV' },
    { at: [0, 0, 0], anchor: 'gm-dist', text: '5. Rede de distribuição: 13,8 kV nos postes' },
    { at: [0, 0, 0], anchor: 'gm-pole', text: '6. Transformador do poste: 220/127 V' },
    { at: [0, 0, 0], anchor: 'gm-house', text: '7. Medidor, quadro e tomada' },
  ],
  describe: () =>
    'Maquete fora de escala, da esquerda para a direita: uma usina hidrelétrica com a represa, a subestação elevadora ao lado, uma linha de transmissão em quatro torres de aço, a subestação abaixadora perto da cidade, uma rua com postes da rede de distribuição e um transformador num deles, e as casas.',
  view: [0.2, 0.75, 1],
  ground: 'nenhum',
  stage: { environment: 'externo', background: '#c9dbe8', margin: 1.05 },
};

const towerSegments: Segment[] = [
  ...towerBody([
    { half: 16, y: 0 },
    { half: 9, y: TOWER_H * 0.45 },
    { half: 4, y: TOWER_H * 0.85 },
    { half: 4, y: TOWER_H },
  ]),
  ...crossArm(-ARM, ARM, TOWER_H * 0.85, 6, 5),
];

/** A substation: gravel pad, fence posts, transformers and a gantry. */
function Substation({ at, size, transformers }: { at: Vec3; size: number; transformers: number }) {
  return (
    <group position={at}>
      <mesh position={[0, 1, 0]}>
        <boxGeometry args={[size, 2, size * 0.7]} />
        <Material color="#b1aea4" roughness={0.95} />
      </mesh>
      {Array.from({ length: transformers }, (_, i) => (
        <group key={i} position={[(i - (transformers - 1) / 2) * 34, 2, -size * 0.12]}>
          <mesh position={[0, 12, 0]}>
            <boxGeometry args={[24, 24, 18]} />
            <Material color="#7d8a91" roughness={0.55} />
          </mesh>
          {[-6, 0, 6].map((x) => (
            <mesh key={x} position={[x, 30, 0]}>
              <cylinderGeometry args={[1.2, 1.8, 12, 8]} />
              <Material color="#6b3a22" roughness={0.3} />
            </mesh>
          ))}
        </group>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * size * 0.35, 30, size * 0.22]}>
          <boxGeometry args={[3, 60, 3]} />
          <Material preset="zinc" />
        </mesh>
      ))}
      <mesh position={[0, 60, size * 0.22]}>
        <boxGeometry args={[size * 0.72, 3, 3]} />
        <Material preset="zinc" />
      </mesh>
    </group>
  );
}

function House({ at, color }: { at: Vec3; color: string }) {
  return (
    <group position={at}>
      <mesh position={[0, 14, 0]}>
        <boxGeometry args={[40, 28, 32]} />
        <Material color={color} roughness={0.85} />
      </mesh>
      <mesh position={[0, 32, 0]} rotation={[0, 0, Math.PI / 4]} scale={[1, 1, 1.15]}>
        <boxGeometry args={[22, 22, 30]} />
        <Material color="#a8553a" roughness={0.8} />
      </mesh>
    </group>
  );
}

/** Wires between two points with a sag. */
function Span({ a, b, sag, radius = 0.6 }: { a: Vec3; b: Vec3; sag: number; radius?: number }) {
  const pts: Vec3[] = Array.from({ length: 7 }, (_, i) => {
    const t = i / 6;
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t),
      a[2] + (b[2] - a[2]) * t,
    ];
  });
  return <Wire points={pts} radius={radius} smooth material={{ preset: 'aluminum' }} />;
}

export default function PowerGridMap() {
  const armY = TOWER_H * 0.85 - 8;
  const phasesX = [-ARM * 0.85, ARM * 0.85];
  return (
    <group>
      {/* Land and the reservoir. */}
      <mesh position={[0, -3, 0]} userData={{ noShadow: true }}>
        <boxGeometry args={[2000, 6, 700]} />
        <Material color="#7c8c55" roughness={0.95} />
      </mesh>
      <mesh position={[-880, 6, -60]}>
        <boxGeometry args={[220, 12, 520]} />
        <Material color="#3d6f8f" roughness={0.1} metalness={0} />
      </mesh>
      {/* Dam and powerhouse. */}
      <mesh position={[-760, 40, -60]}>
        <boxGeometry args={[30, 80, 420]} />
        <Material color="#c2bfb6" roughness={0.9} />
      </mesh>
      <mesh position={[-720, 20, -60]}>
        <boxGeometry args={[50, 40, 140]} />
        <Material color="#a19d93" roughness={0.85} />
      </mesh>
      <Anchor name="gm-plant" position={[-720, 50, -60]} />
      <Substation at={[-640, 0, 60]} size={110} transformers={3} />
      <Anchor name="gm-up" position={[-640, 70, 80]} />
      {/* Transmission line. */}
      {TOWERS.map((x) => (
        <group key={x} position={[x, 0, 60]} rotation={[0, Math.PI / 2, 0]}>
          <Lattice segments={towerSegments} radius={0.8} />
        </group>
      ))}
      {phasesX.map((dz) =>
        TOWERS.slice(0, -1).map((x, i) => (
          <Span
            key={`${dz}-${x}`}
            a={[x, armY, 60 + dz]}
            b={[TOWERS[i + 1]!, armY, 60 + dz]}
            sag={18}
          />
        )),
      )}
      {phasesX.map((dz) => (
        <group key={dz}>
          <Span a={[-610, 60, 60 + dz * 0.5]} b={[TOWERS[0]!, armY, 60 + dz]} sag={6} />
          <Span a={[TOWERS.at(-1)!, armY, 60 + dz]} b={[215, 60, 60 + dz * 0.5]} sag={6} />
        </group>
      ))}
      <Anchor name="gm-line" position={[-215, TOWER_H, 60]} />
      <Substation at={[260, 0, 60]} size={100} transformers={2} />
      <Anchor name="gm-down" position={[260, 70, 80]} />
      {/* Distribution street with poles and houses. */}
      <mesh position={[650, 0.5, 130]}>
        <boxGeometry args={[560, 1, 50]} />
        <Material color="#4b4d50" roughness={0.9} />
      </mesh>
      {POLES.map((x) => (
        <group key={x} position={[x, 0, 100]}>
          <mesh position={[0, 40, 0]}>
            <boxGeometry args={[3, 80, 3]} />
            <Material color="#b6b2a8" roughness={0.9} />
          </mesh>
          <mesh position={[0, 78, 0]}>
            <boxGeometry args={[3, 2, 20]} />
            <Material color="#b9b5aa" />
          </mesh>
        </group>
      ))}
      {[-8, 0, 8].map((dz) => (
        <group key={dz}>
          <Span a={[290, 60, 60 + dz]} b={[POLES[0]!, 80, 100 + dz]} sag={4} radius={0.4} />
          {POLES.slice(0, -1).map((x, i) => (
            <Span
              key={x}
              a={[x, 80, 100 + dz]}
              b={[POLES[i + 1]!, 80, 100 + dz]}
              sag={3}
              radius={0.4}
            />
          ))}
        </group>
      ))}
      <Anchor name="gm-dist" position={[485, 84, 100]} />
      <mesh position={[POLES[2]! + 6, 62, 100]}>
        <cylinderGeometry args={[5, 5, 14, 14]} />
        <Material color="#8c969c" roughness={0.55} />
      </mesh>
      <Anchor name="gm-pole" position={[POLES[2]! + 10, 66, 100]} />
      {[
        [470, '#e8d9b5'],
        [580, '#cfe0d6'],
        [690, '#f0c9a8'],
        [800, '#d9d2e6'],
        [900, '#e6e1d3'],
      ].map(([x, c]) => (
        <group key={x as number}>
          <House at={[x as number, 0, 190]} color={c as string} />
          <Span
            a={[(x as number) - 30, 70, 104]}
            b={[x as number, 26, 174]}
            sag={3}
            radius={0.35}
          />
        </group>
      ))}
      <Anchor name="gm-house" position={[690, 46, 190]} />
    </group>
  );
}
