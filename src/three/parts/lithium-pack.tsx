/**
 * A 12,8 V LiFePO4 pack: four 100 Ah prismatic cells in series (typical
 * 173 × 48 × 170 mm each), copper bus bars, the sense wires of the battery
 * management system (BMS) and the BMS board with its MOSFETs, which opens the
 * circuit when a cell leaves its limits.
 */
import { formatNumber } from '../core/format';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import type { PartMeta } from '../types';
import { RoundedBox } from './_lesson-scene-kit';
import { Cable, Label, Lamp } from './_pv-equipment';

export interface LithiumPackProps {
  /** State of charge (%). */
  charge?: number;
  /** BMS has opened the circuit. */
  tripped?: boolean;
}

export const meta: PartMeta = {
  id: 'lithium-pack',
  label: 'Banco de lítio (LiFePO4) com BMS',
  category: 'energia',
  summary:
    'Quatro células de fosfato de ferro-lítio em série, 12,8 V, com a placa de gerenciamento (BMS) que mede cada célula e abre o circuito quando algo passa do limite.',
  defaults: { charge: 70, tripped: false },
  controls: {
    charge: { kind: 'number', label: 'Carga', min: 0, max: 100, step: 5, unit: '%' },
    tripped: { kind: 'toggle', label: 'BMS em proteção (corte)' },
  },
  annotations: (p) => [
    { at: [-78, 176, 0], text: 'Célula prismática de 3,2 V e 100 Ah' },
    { at: [0, 186, 62], text: 'Barras de cobre ligam as células em série' },
    { at: [0, 0, 0], anchor: 'sensores', text: 'Fios de medição: a tensão de cada célula' },
    {
      at: [0, 0, 0],
      anchor: 'bms',
      text: p.tripped ? 'BMS abriu os MOSFETs: bateria em corte' : 'BMS: protege e balanceia',
    },
    { at: [150, 215, -55], text: 'Terminal positivo (+)', exploded: false },
    { at: [-150, 215, 55], text: 'Terminal negativo (−), passa pelo BMS', exploded: false },
  ],
  explode: true,
  describe: (p) =>
    `Banco de quatro células LiFePO4 com ${formatNumber(Number(p.charge))} % de carga; ${p.tripped ? 'o BMS cortou o circuito.' : 'o BMS está liberando a corrente.'}`,
  view: [0.6, 0.75, 1],
};

const X = [-78, -26, 26, 78];

export default function LithiumPack(props: LithiumPackProps) {
  const p = { ...meta.defaults, ...props } as Required<LithiumPackProps>;
  const lit = Math.ceil(p.charge / 25);

  return (
    <group>
      {X.map((x, i) => (
        <Explode key={x} offset={[x * 0.9, 0, 0]}>
          <RoundedBox size={[48, 170, 170]} radius={6} position={[x, 87, 0]}>
            <Material preset="pvc" color="#2463b0" />
          </RoundedBox>
          <mesh position={[x, 173, 0]}>
            <boxGeometry args={[44, 3, 160]} />
            <Material preset="aluminum" />
          </mesh>
          {[-55, 55].map((z) => (
            <mesh key={z} position={[x, 179, z]}>
              <cylinderGeometry args={[9, 9, 9, 24]} />
              <Material preset="aluminum" />
            </mesh>
          ))}
          <Label
            lines={['LiFePO4', '3,2 V  100 Ah']}
            width={120}
            height={50}
            position={[x + 24.4, 90, 0]}
            rotation={[0, Math.PI / 2, 0]}
          />
          <Label
            lines={[i % 2 ? '− +' : '+ −']}
            width={26}
            height={60}
            position={[x, 175, 0]}
            rotation={[-Math.PI / 2, 0, -Math.PI / 2]}
          />
        </Explode>
      ))}

      {/* Series bus bars, alternating front and back. */}
      <Explode offset={[0, 60, 0]}>
        {(
          [
            [-52, 55],
            [0, -55],
            [52, 55],
          ] as const
        ).map(([x, z]) => (
          <RoundedBox key={x} size={[66, 4, 20]} radius={1.5} position={[x, 186, z]}>
            <Material preset="copper" />
          </RoundedBox>
        ))}
      </Explode>

      {/* BMS board in front of the cells. */}
      <Explode offset={[0, 0, 90]}>
        <mesh position={[0, 70, 96]}>
          <boxGeometry args={[190, 80, 2]} />
          <Material preset="epoxyBlack" color="#1f5c3a" />
        </mesh>
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} position={[-62 + i * 25, 55, 101]}>
            <boxGeometry args={[18, 24, 7]} />
            <Material preset="epoxyBlack" />
          </mesh>
        ))}
        <mesh position={[-60, 90, 100]}>
          <boxGeometry args={[18, 18, 4]} />
          <Material preset="epoxyBlack" />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <Lamp key={i} position={[20 + i * 14, 92, 99]} color="#27c46b" on={i < lit} />
        ))}
        <Lamp position={[82, 92, 99]} color="#e5484d" on={p.tripped} radius={4} />
        <Anchor name="bms" position={[0, 70, 108]} />
      </Explode>

      {/* Sense wires. */}
      <Explode offset={[0, 40, 45]}>
        {[-78, -52, 0, 52, 78].map((x, i) => (
          <Cable
            key={x}
            points={[
              [x, 190, i % 2 ? 55 : -55],
              [x, 205, 80],
              [-70 + i * 8, 112, 99],
            ]}
            color="#d7d7d7"
            radius={1.4}
          />
        ))}
        <Anchor name="sensores" position={[-60, 185, 85]} />
      </Explode>

      {/* Main leads. */}
      <Cable
        points={[
          [78, 186, -55],
          [110, 210, -55],
          [180, 215, -55],
        ]}
        color="#b3261e"
        radius={6}
      />
      <Cable
        points={[
          [-78, 186, 55],
          [-110, 150, 100],
          [-90, 80, 99],
        ]}
        color="#1b1b1b"
        radius={6}
      />
      <Cable
        points={[
          [-90, 45, 99],
          [-130, 60, 120],
          [-180, 215, 55],
        ]}
        color="#1b1b1b"
        radius={6}
      />
    </group>
  );
}
