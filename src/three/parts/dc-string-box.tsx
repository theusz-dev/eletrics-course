/**
 * The DC protection box of a two-string array (typical 300 × 220 × 110 mm,
 * clear lid): a string fuse in each pole, a DC surge protector to earth and a
 * DC isolator rated for the string voltage, with red and black cables in from
 * the roof and out to the inverter.
 */
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import type { PartMeta } from '../types';
import { RoundedBox } from './_lesson-scene-kit';
import { Cable, Label } from './_pv-equipment';

export interface DcStringBoxProps {
  /** DC isolator closed. */
  closed?: boolean;
}

export const meta: PartMeta = {
  id: 'dc-string-box',
  label: 'String box (proteção CC)',
  category: 'energia',
  summary:
    'Caixa de proteção do lado de corrente contínua: fusíveis das strings, protetor de surto (DPS) e chave seccionadora própria para CC.',
  defaults: { closed: true },
  controls: { closed: { kind: 'toggle', label: 'Chave CC fechada' } },
  annotations: (p) => [
    { at: [0, 0, 0], anchor: 'fusiveis', text: 'Porta-fusíveis gPV: um por polo de cada string' },
    { at: [0, 0, 0], anchor: 'dps', text: 'DPS de CC: desvia o surto para o aterramento' },
    {
      at: [0, 0, 0],
      anchor: 'chave',
      text: p.closed
        ? 'Chave seccionadora CC fechada'
        : 'Chave aberta: os cabos do telhado continuam energizados',
    },
    { at: [-120, 6, 40], text: 'Cabos solares vindos do telhado' },
    { at: [95, 6, 40], text: 'Saída para o inversor' },
    { at: [0, 0, 0], anchor: 'terra', text: 'Cabo de aterramento (verde e amarelo)' },
  ],
  explode: true,
  describe: (p) =>
    `Caixa de proteção CC com fusíveis, protetor de surto e chave seccionadora ${p.closed ? 'fechada' : 'aberta'}.`,
  view: [0.45, 0.9, 1],
};

export default function DcStringBox(props: DcStringBoxProps) {
  const p = { ...meta.defaults, ...props } as Required<DcStringBoxProps>;

  return (
    <group>
      {/* Box: base and walls. */}
      <mesh position={[0, 4, 0]}>
        <boxGeometry args={[300, 8, 220]} />
        <Material preset="absGray" />
      </mesh>
      {[-106, 106].map((z) => (
        <mesh key={z} position={[0, 26, z]}>
          <boxGeometry args={[300, 44, 8]} />
          <Material preset="absGray" />
        </mesh>
      ))}
      {[-146, 146].map((x) => (
        <mesh key={x} position={[x, 26, 0]}>
          <boxGeometry args={[8, 44, 204]} />
          <Material preset="absGray" />
        </mesh>
      ))}
      {/* DIN rail. */}
      <mesh position={[0, 11, -5]}>
        <boxGeometry args={[270, 6, 35]} />
        <Material preset="zinc" />
      </mesh>

      {/* Four fuse holders. */}
      <Explode offset={[0, 40, 0]}>
        {[0, 1, 2, 3].map((i) => (
          <group key={i} position={[-112 + i * 20, 14, -5]}>
            <RoundedBox size={[18, 52, 82]} radius={2} position={[0, 26, 0]}>
              <Material preset="absWhite" />
            </RoundedBox>
            <mesh position={[0, 54, 0]}>
              <boxGeometry args={[12, 6, 40]} />
              <Material preset="pvc" color={i % 2 ? '#22262b' : '#b3261e'} />
            </mesh>
          </group>
        ))}
        <Anchor name="fusiveis" position={[-82, 70, -5]} />
      </Explode>

      {/* Surge protector. */}
      <Explode offset={[0, 60, 0]}>
        <RoundedBox size={[54, 58, 82]} radius={2} position={[-4, 43, -5]}>
          <Material preset="absWhite" />
        </RoundedBox>
        {[-20, -4, 12].map((x) => (
          <mesh key={x} position={[x, 73, -5]}>
            <boxGeometry args={[14, 3, 46]} />
            <Material preset="pvc" color="#e0a100" />
          </mesh>
        ))}
        <Label
          lines={['DPS CC', '600 V']}
          width={50}
          height={24}
          position={[-4, 75, 26]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
        <Anchor name="dps" position={[-4, 82, -5]} />
      </Explode>

      {/* DC isolator with rotary handle. */}
      <Explode offset={[0, 40, 0]}>
        <RoundedBox size={[78, 48, 82]} radius={3} position={[78, 38, -5]}>
          <Material preset="absDark" />
        </RoundedBox>
        <mesh position={[78, 68, -5]}>
          <cylinderGeometry args={[27, 27, 10, 40]} />
          <Material preset="pvc" color="#f2b200" />
        </mesh>
        <mesh position={[78, 78, -5]} rotation={[0, p.closed ? 0 : Math.PI / 2, 0]}>
          <boxGeometry args={[14, 12, 48]} />
          <Material preset="pvc" color="#c4322b" />
        </mesh>
        <Anchor name="chave" position={[78, 90, -5]} />
      </Explode>

      {/* Cables in (two strings) and out. */}
      {[0, 1, 2, 3].map((i) => (
        <Cable
          key={i}
          points={[
            [-112 + i * 20, 20, 38],
            [-112 + i * 20, 20, 78],
            [-135 + i * 14, 16, 150],
          ]}
          color={i % 2 ? '#1b1b1b' : '#b3261e'}
        />
      ))}
      {[64, 92].map((x, i) => (
        <Cable
          key={x}
          points={[
            [x, 24, 38],
            [x, 20, 80],
            [x + 24, 16, 150],
          ]}
          color={i ? '#1b1b1b' : '#b3261e'}
        />
      ))}
      <Cable
        points={[
          [-4, 24, 36],
          [-4, 16, 80],
          [8, 14, 150],
        ]}
        color="#3f8f2f"
        radius={3.5}
      />
      <Anchor name="terra" position={[4, 18, 120]} />

      {/* Clear lid, lifted in the exploded view. */}
      <Explode offset={[0, 170, -40]}>
        <mesh position={[0, 96, 0]}>
          <boxGeometry args={[300, 3, 220]} />
          <meshStandardMaterial color="#cfe6f5" transparent opacity={0.16} depthWrite={false} />
        </mesh>
      </Explode>
    </group>
  );
}
