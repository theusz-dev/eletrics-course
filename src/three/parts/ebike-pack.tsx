/**
 * A 36 V electric bicycle pack, "10S4P": forty 18650 cells in ten parallel
 * groups of four, the groups in series. Nickel strips spot-welded on the cell
 * ends, fish paper on the positive ends, the balance wires of every group to
 * the BMS board, the discharge leads and the heat-shrink wrap. Typical size
 * of a frame-mounted brick (about 190 × 80 × 70 mm without the case).
 */
import { formatNumber } from '../core/format';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import { Wire } from '../shapes/Wire';
import type { PartMeta, Vec3 } from '../types';
import { RoundedBox, Tag } from './_lesson-scene-kit';

export interface EbikePackProps {
  /** Group (1 to 10) marked as the weak one; 0 marks none. */
  weakGroup?: number;
  /** Show the voltage of every group above it. */
  voltages?: boolean;
}

const S = 10;
const P = 4;
const D = 18.4;
const H = 65;
const PITCH = 18.8;
const X0 = -((S - 1) * PITCH) / 2;
const Z0 = -((P - 1) * PITCH) / 2;
const TOP = H + 0.3;
const WRAP: Vec3 = [S * PITCH + 8, H + 8, P * PITCH + 26];

/** Resting voltage of each group in the default (healthy) pack, typical. */
const REST = 3.9;

export const meta: PartMeta = {
  id: 'ebike-pack',
  label: 'Bateria de bicicleta elétrica (10S4P)',
  category: 'energia',
  summary:
    'Quarenta células 18650 em dez grupos de quatro em paralelo, os grupos em série: 36 V nominais. Tiras de níquel, fios de balanceamento e a placa BMS.',
  defaults: { weakGroup: 0, voltages: false },
  controls: {
    weakGroup: { kind: 'number', label: 'Grupo fraco (0 = nenhum)', min: 0, max: 10, step: 1 },
    voltages: { kind: 'toggle', label: 'Mostrar a tensão de cada grupo' },
  },
  annotations: (p) => {
    const list: { at: Vec3; text: string; anchor?: string; exploded?: boolean }[] = [
      { at: [X0, TOP + 1, Z0], text: 'Grupo 1: quatro células em paralelo' },
      {
        at: [X0 + PITCH * 0.5, TOP + 1, 0],
        text: 'Tira de níquel soldada a ponto: liga um grupo ao seguinte, em série',
      },
      { at: [0, 0, 0], anchor: 'bms', text: 'BMS: mede os dez grupos e corta a corrente' },
      { at: [0, 0, 0], anchor: 'balance', text: 'Fios de balanceamento: um por grupo' },
      { at: [0, 0, 0], anchor: 'leads', text: 'Saída de descarga: 36 V para o controlador' },
      {
        at: [0, 0, 0],
        anchor: 'wrap',
        text: 'Termorretrátil e espuma: seguram e protegem o conjunto',
        exploded: true,
      },
    ];
    const w = Number(p.weakGroup);
    if (w >= 1 && w <= S)
      list.push({
        at: [X0 + (w - 1) * PITCH, TOP + 2, Z0 + PITCH * (P - 1)],
        text: `Grupo ${w}: menos capacidade, cai primeiro`,
      });
    return list;
  },
  explode: true,
  describe: (p) => {
    const w = Number(p.weakGroup);
    const weak =
      w >= 1 && w <= S
        ? ` O grupo ${w} está fraco: tem menos capacidade que os outros e é o primeiro a chegar ao limite.`
        : '';
    return `Bateria 10S4P de bicicleta elétrica: 40 células 18650, ${formatNumber(36)} V nominais (42 V cheia), cerca de ${formatNumber(12)} Ah e ${formatNumber(432)} Wh com células de 3.000 mAh (típico).${weak}`;
  },
  view: [0.5, 0.8, 1],
};

const groupX = (i: number) => X0 + i * PITCH;
const cellZ = (j: number) => Z0 + j * PITCH;

export default function EbikePack(props: EbikePackProps) {
  const p = { ...meta.defaults, ...props } as Required<EbikePackProps>;
  const weak = Math.round(Number(p.weakGroup));

  const cells = [];
  for (let i = 0; i < S; i++) {
    const up = i % 2 === 0; // positive end on top for even groups
    const isWeak = weak === i + 1;
    for (let j = 0; j < P; j++) {
      const x = groupX(i);
      const z = cellZ(j);
      cells.push(
        <group key={`${i}-${j}`} position={[x, 0, z]}>
          <mesh position={[0, H / 2, 0]} castShadow>
            <cylinderGeometry args={[D / 2, D / 2, H - 1, 28]} />
            <Material
              preset="pvc"
              color={isWeak ? '#a0453a' : i % 2 ? '#2f5fa8' : '#3a6fbd'}
              roughness={0.32}
              clearcoat={0.6}
            />
          </mesh>
          {/* End caps: the nub of the positive cap or the flat steel bottom. */}
          {[0, H].map((y) => {
            const positive = up === y > 0;
            return (
              <mesh key={y} position={[0, y > 0 ? H - 0.3 : 0.3, 0]}>
                <cylinderGeometry args={[positive ? D * 0.2 : D * 0.42, D * 0.45, 0.8, 24]} />
                <Material preset="nickel" roughness={0.3} />
              </mesh>
            );
          })}
          {/* Fish-paper ring on the positive end. */}
          <mesh
            position={[0, up ? H + 0.15 : -0.15, 0]}
            rotation={[up ? -Math.PI / 2 : Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[D * 0.3, D / 2, 28]} />
            <Material preset="paper" color="#e8dfc0" roughness={0.9} />
          </mesh>
        </group>,
      );
    }
  }

  // Nickel strips: along each group, and bridges that put the groups in series.
  const strips = [];
  for (let i = 0; i < S; i++) {
    for (const y of [TOP, -0.3]) {
      strips.push(
        <mesh key={`g${i}${y}`} position={[groupX(i), y, 0]}>
          <boxGeometry args={[8, 0.3, P * PITCH - 6]} />
          <Material preset="nickel" color="#d8d8d2" roughness={0.35} />
        </mesh>,
      );
    }
  }
  for (let i = 0; i < S - 1; i++) {
    const y = i % 2 === 0 ? TOP : -0.3; // top bridges join 1–2, 3–4…; bottom ones 2–3, 4–5…
    for (let j = 0; j < P; j++) {
      strips.push(
        <mesh key={`b${i}-${j}`} position={[groupX(i) + PITCH / 2, y, cellZ(j)]}>
          <boxGeometry args={[PITCH, 0.3, 5]} />
          <Material preset="nickel" color="#d8d8d2" roughness={0.35} />
        </mesh>,
      );
    }
  }

  // Spot-weld dots on the top strips.
  const welds = [];
  for (let i = 0; i < S; i++)
    for (let j = 0; j < P; j++)
      for (const dx of [-1.6, 1.6])
        welds.push(
          <mesh key={`w${i}-${j}-${dx}`} position={[groupX(i) + dx, TOP + 0.18, cellZ(j)]}>
            <cylinderGeometry args={[0.55, 0.55, 0.1, 10]} />
            <Material color="#7d7e78" roughness={0.6} />
          </mesh>,
        );

  const bmsZ = Z0 + P * PITCH - PITCH / 2 + 6;
  const balance = [];
  for (let i = 0; i <= S; i++) {
    const x = i < S ? groupX(i) : groupX(S - 1) + 4;
    const tap: Vec3 = [x, TOP + 0.4, cellZ(P - 1) + 2];
    const end: Vec3 = [-60 + i * 5, H * 0.72, bmsZ + 1.5];
    balance.push(
      <Wire
        key={`bal${i}`}
        points={[tap, [x, TOP + 4, bmsZ - 2], [end[0], TOP + 2, bmsZ + 1.5], end]}
        radius={0.55}
        smooth
        material={{ preset: 'pvc', color: i === 0 ? '#111111' : '#e23b2e' }}
      />,
    );
  }

  return (
    <group position={[0, 1, 0]}>
      {cells}
      {strips}
      {welds}
      <Anchor name="cells" position={[0, H / 2, 0]} />

      {/* BMS board along the long side. */}
      <group position={[0, H * 0.5, bmsZ + 3]}>
        <RoundedBox size={[150, 42, 1.6]} radius={0.6}>
          <Material preset="solderMask" />
        </RoundedBox>
        {[-40, -26, -12, 2].map((x) => (
          <mesh key={x} position={[x + 40, -6, 2.2]}>
            <boxGeometry args={[10, 9, 2.6]} />
            <Material preset="epoxyBlack" />
          </mesh>
        ))}
        {[-60, -50, -40, -30, -20].map((x) => (
          <mesh key={x} position={[x, 8, 1.4]}>
            <boxGeometry args={[3.2, 1.6, 1.2]} />
            <Material preset="epoxyBlack" />
          </mesh>
        ))}
        <mesh position={[-20, -2, 1.8]}>
          <boxGeometry args={[8, 8, 1.6]} />
          <Material preset="epoxyBlack" />
        </mesh>
        <mesh position={[-38, H * 0.22, 1.6]}>
          <boxGeometry args={[60, 5, 4]} />
          <Material preset="absWhite" />
        </mesh>
        <Tag text="BMS 10S" width={22} height={5} position={[-55, -14, 0.9]} color="#f3f3f3" />
        <Anchor name="bms" position={[30, 0, 3]} />
      </group>
      {balance}
      <Anchor name="balance" position={[-20, TOP + 3, bmsZ - 1]} />

      {/* Discharge leads from the pack ends through the BMS. */}
      <Wire
        points={[
          [groupX(S - 1), TOP + 0.4, Z0],
          [groupX(S - 1) + 14, TOP + 2, Z0],
          [groupX(S - 1) + 30, H * 0.8, Z0 + 10],
          [groupX(S - 1) + 55, H * 0.6, Z0 + 14],
        ]}
        radius={1.6}
        smooth
        material={{ preset: 'pvc', color: '#d22f27' }}
      />
      <Wire
        points={[
          [60, H * 0.3, bmsZ + 4],
          [groupX(S - 1) + 20, H * 0.3, bmsZ + 4],
          [groupX(S - 1) + 34, H * 0.5, Z0 + 20],
          [groupX(S - 1) + 55, H * 0.55, Z0 + 20],
        ]}
        radius={1.6}
        smooth
        material={{ preset: 'pvc', color: '#1a1a1a' }}
      />
      <RoundedBox
        size={[16, 8, 16]}
        radius={1.2}
        position={[groupX(S - 1) + 63, H * 0.58, Z0 + 17]}
      >
        <Material preset="absYellow" />
      </RoundedBox>
      <Anchor name="leads" position={[groupX(S - 1) + 63, H * 0.58 + 4, Z0 + 17]} />

      {p.voltages &&
        Array.from({ length: S }, (_, i) => {
          const v = weak === i + 1 ? REST - 0.45 : REST;
          return (
            <Tag
              key={`v${i}`}
              text={`${formatNumber(v, 3)} V`}
              width={16}
              height={5}
              position={[groupX(i), TOP + 8, Z0 - 2]}
              rotation={[-Math.PI / 4, 0, 0]}
              color={weak === i + 1 ? '#b3261e' : '#1c1d20'}
              background="#ffffff"
            />
          );
        })}

      {/* Heat-shrink wrap, lifted off in the exploded view. */}
      <Explode offset={[0, H * 1.4, 0]}>
        <RoundedBox size={WRAP} radius={5} position={[0, H / 2, (bmsZ + 3 + Z0) / 2 - 4]}>
          <Material
            color="#1d4f9c"
            roughness={0.35}
            transparent
            opacity={0.38}
            depthWrite={false}
          />
        </RoundedBox>
        <Anchor name="wrap" position={[WRAP[0] / 2 - 10, H + 4, 0]} />
      </Explode>
    </group>
  );
}
