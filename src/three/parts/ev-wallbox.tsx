/**
 * A 7 kW single-phase car charger on the garage wall (mode 3): the box with
 * its status light, the cable with a type 2 connector resting on its holder
 * and, next to it, the dedicated board with its own breaker, RCD and surge
 * protector.
 */
import { formatNumber } from '../core/format';
import { Anchor } from '../core/view';
import { Material } from '../materials/Material';
import type { PartMeta } from '../types';
import { RoundedBox } from './_lesson-scene-kit';
import { Cable, Label, Lamp } from './_pv-equipment';

export interface EvWallboxProps {
  /** Current offered to the car (A). */
  amps?: number;
  charging?: boolean;
}

export const meta: PartMeta = {
  id: 'ev-wallbox',
  label: 'Estação de recarga (wallbox)',
  category: 'energia',
  summary:
    'Carregador de parede em corrente alternada para carro elétrico, com conector tipo 2 e quadro próprio com disjuntor, DR e protetor de surto.',
  defaults: { amps: 32, charging: true },
  controls: {
    amps: {
      kind: 'select',
      label: 'Corrente ajustada',
      options: [8, 16, 24, 32].map((v) => ({ value: v, label: `${v} A` })),
    },
    charging: { kind: 'toggle', label: 'Carregando' },
  },
  annotations: (p) => [
    {
      at: [0, 290, 95],
      text: p.charging ? 'Luz azul: carregando' : 'Luz verde: pronto, sem carro',
    },
    { at: [0, 0, 0], anchor: 'conector', text: 'Conector tipo 2, o padrão usado no Brasil' },
    { at: [-40, 60, 60], text: 'Cabo: só energiza depois de o carro se identificar' },
    { at: [270, 330, 60], text: 'Disjuntor exclusivo do circuito' },
    { at: [320, 330, 60], text: 'DR de 30 mA' },
    { at: [370, 330, 60], text: 'DPS' },
  ],
  describe: (p) =>
    `Estação de recarga de parede ajustada para ${formatNumber(Number(p.amps))} A, ${p.charging ? 'carregando um carro' : 'aguardando'}, com quadro de proteção ao lado.`,
  view: [0.35, 0.2, 1],
};

export default function EvWallbox(props: EvWallboxProps) {
  const p = { ...meta.defaults, ...props } as Required<EvWallboxProps>;
  const kw = (Number(p.amps) * 220) / 1000;

  return (
    <group>
      {/* Wall. */}
      <mesh position={[110, 260, -12]}>
        <boxGeometry args={[760, 520, 20]} />
        <Material preset="absWhite" color="#d9d4c8" roughness={0.95} />
      </mesh>

      <RoundedBox size={[210, 300, 90]} radius={36} position={[0, 260, 43]}>
        <Material preset="absDark" />
      </RoundedBox>
      <RoundedBox size={[150, 120, 6]} radius={3} position={[0, 250, 89]}>
        <Material preset="absBlack" roughness={0.15} />
      </RoundedBox>
      <Label
        lines={[`${formatNumber(Number(p.amps))} A`, `até ${formatNumber(kw, 1)} kW`]}
        width={120}
        height={70}
        position={[0, 248, 92.6]}
        background="#0d1b26"
        color="#bfeaff"
      />
      <RoundedBox size={[90, 10, 6]} radius={3} position={[0, 345, 89]}>
        <meshStandardMaterial
          color={p.charging ? '#3d8bff' : '#27c46b'}
          emissive={p.charging ? '#3d8bff' : '#27c46b'}
          emissiveIntensity={1.3}
        />
      </RoundedBox>

      {/* Holster and connector. */}
      <group position={[-190, 230, 34]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[46, 46, 40, 40]} />
          <Material preset="absBlack" />
        </mesh>
        <mesh position={[0, 0, 48]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[34, 36, 70, 40]} />
          <Material preset="pbtBlack" />
        </mesh>
        <RoundedBox size={[40, 90, 40]} radius={14} position={[0, -50, 68]}>
          <Material preset="pbtBlack" />
        </RoundedBox>
        <Anchor name="conector" position={[0, 10, 90]} />
      </group>
      <Cable
        points={[
          [-40, 115, 60],
          [-40, 40, 80],
          [-120, 20, 90],
          [-190, 60, 110],
          [-190, 140, 102],
        ]}
        color="#17191c"
        radius={11}
      />

      {/* Dedicated protection board. */}
      <RoundedBox size={[190, 170, 40]} radius={8} position={[320, 300, 18]}>
        <Material preset="absWhite" />
      </RoundedBox>
      {[270, 320, 370].map((x, i) => (
        <group key={x}>
          <RoundedBox size={[40, 92, 30]} radius={3} position={[x, 300, 46]}>
            <Material preset="absGray" />
          </RoundedBox>
          <mesh position={[x, 300, 66]}>
            <boxGeometry args={[18, 30, 14]} />
            <Material preset="pvc" color={['#20262d', '#1f6fb2', '#e0a100'][i]!} />
          </mesh>
        </group>
      ))}
      <Lamp position={[370, 335, 62]} color="#27c46b" on />
      <Cable
        points={[
          [105, 190, 10],
          [190, 190, 10],
          [190, 250, 10],
          [228, 250, 10],
        ]}
        color="#8d9199"
        radius={12}
      />
    </group>
  );
}
