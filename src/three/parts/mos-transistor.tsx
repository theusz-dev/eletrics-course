/**
 * A planar N-channel MOS transistor of a chip, blown up about a million
 * times (lessons 35.2 and 35.6): a block of P-type silicon with oxide-filled
 * isolation trenches, the gate oxide, the polysilicon gate with its spacers,
 * the N+ source and drain, the contacts through the insulator and the first
 * copper wires. `stage` builds it in the order of the factory (0 = bare
 * wafer … 6 = metal 1); `vgs` above the threshold opens the inversion
 * channel under the gate (the thin blue sheet). Colours follow the course:
 * P-type red, N-type blue. Proportions are a drawing, not to scale: the real
 * gate oxide is a hundred times thinner than the gate is long.
 */
import { Material } from '../materials/Material';
import { formatNumber } from '../core/format';
import type { PartMeta, PartProps, Vec3 } from '../types';
import { RoundedBox, Tag } from './_lesson-scene-kit';

export interface MosTransistorProps {
  /** Factory stage: 0 wafer, 1 isolation, 2 gate oxide, 3 gate, 4 source and drain, 5 contacts, 6 metal 1. */
  stage?: number;
  /** Gate-to-source voltage (V). */
  vgs?: number;
}

/** Threshold voltage of the drawn transistor (V). */
export const VTH = 0.35;

const W = 140; // x: source → drain
const D = 60; // z
const SUB = 44; // substrate height
const STI = 16; // isolation trench width
const ACT = W / 2 - STI; // half width of the active area
const GL = 10; // half gate length
const OX = 1.6; // gate oxide (exaggerated)
const POLY = 16;
const SPACER = 4;
const SD_DEPTH = 11;
const ILD = 40; // insulator over the silicon
const M1 = 8;

const P_SI = '#d9837a';
const N_SI = '#5f8fe0';
const OXIDE = '#eef3f6';
const POLY_SI = '#8e8a86';
const NITRIDE = '#c9b98d';
const TUNGSTEN = '#9ea4ab';

const read = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    stage: Math.round(Math.min(Math.max(Number(p.stage) || 0, 0), 6)),
    vgs: Math.min(Math.max(Number(p.vgs) || 0, 0), 1.2),
  };
};

const STAGE_NAMES = [
  'wafer de silício tipo P',
  'isolamento por valas de óxido',
  'óxido de porta',
  'porta de polissilício',
  'fonte e dreno N+',
  'isolante e contatos de tungstênio',
  'primeira camada de fios de cobre',
];

export const meta: PartMeta = {
  id: 'mos-transistor',
  label: 'Transistor MOS de um chip, ampliado',
  category: 'semicondutores',
  summary:
    'Um transistor MOS canal N de um chip, ampliado cerca de um milhão de vezes: silício tipo P, isolamento, óxido de porta, porta de polissilício, fonte e dreno N+, contatos e o primeiro metal. Pode ser montado etapa por etapa, como na fábrica.',
  defaults: { stage: 6, vgs: 0 },
  controls: {
    stage: { kind: 'number', label: 'Etapa da fabricação', min: 0, max: 6, step: 1 },
    vgs: { kind: 'number', label: 'Tensão na porta', min: 0, max: 1.2, step: 0.05, unit: 'V' },
  },
  annotations: [
    { at: [-W / 2 + 20, SUB * 0.45, D / 2], text: 'Silício tipo P (substrato)' },
    { at: [W / 2 - STI / 2, SUB - 4, D / 2], text: 'Vala de isolamento cheia de óxido' },
    { at: [-ACT / 2 - GL / 2, SUB - SD_DEPTH / 2, D / 2], text: 'Fonte N+' },
    { at: [ACT / 2 + GL / 2, SUB - SD_DEPTH / 2, D / 2], text: 'Dreno N+' },
    { at: [0, SUB + OX + POLY * 0.6, D / 2], text: 'Porta de polissilício' },
    { at: [0, SUB + OX / 2, D / 2], text: 'Óxido de porta, o isolante mais fino do chip' },
    { at: [ACT / 2 + GL / 2, SUB + ILD * 0.6, 0], text: 'Contato de tungstênio' },
    { at: [-ACT / 2 - GL / 2, SUB + ILD + M1 / 2, 0], text: 'Metal 1: fio de cobre' },
  ],
  describe: (props) => {
    const p = read(props);
    const channel =
      p.stage >= 4
        ? p.vgs > VTH
          ? ` Com ${formatNumber(p.vgs, 2)} V na porta, acima do limiar de ${formatNumber(VTH, 2)} V, uma camada fina de elétrons forma o canal entre a fonte e o dreno.`
          : ` Com ${formatNumber(p.vgs, 2)} V na porta, abaixo do limiar, não há canal: o transistor está desligado.`
        : '';
    return `Transistor MOS canal N de um chip, ampliado e em corte, na etapa ${p.stage} de 6: ${STAGE_NAMES[p.stage]}.${channel}`;
  },
  view: [0.55, 0.5, 1.15],
  ground: 'nenhum',
  stage: { margin: 1.12 },
};

function Block({
  from,
  to,
  color,
  opacity,
  roughness = 0.55,
  metalness = 0,
  glow = 0,
}: {
  from: Vec3;
  to: Vec3;
  color: string;
  opacity?: number;
  roughness?: number;
  metalness?: number;
  glow?: number;
}) {
  const size: Vec3 = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const at: Vec3 = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2];
  return (
    <mesh position={at} userData={opacity !== undefined ? { noShadow: true } : undefined}>
      <boxGeometry args={size} />
      <Material
        color={color}
        roughness={roughness}
        metalness={metalness}
        transparent={opacity !== undefined}
        opacity={opacity ?? 1}
        depthWrite={opacity === undefined}
        emissive={glow > 0 ? color : undefined}
        emissiveIntensity={glow}
      />
    </mesh>
  );
}

export default function MosTransistor(props: MosTransistorProps) {
  const { stage, vgs } = read(props as PartProps);
  const z0 = -D / 2;
  const z1 = D / 2;
  const top = SUB;
  const on = stage >= 4 && vgs > VTH;
  const strength = Math.min(1, (vgs - VTH) / 0.6);
  const sx = ACT / 2 + GL / 2; // source/drain contact x

  return (
    <group>
      {/* Substrate: lower block plus the active area between the trenches. */}
      <Block
        from={[-W / 2, 0, z0]}
        to={[W / 2, stage >= 1 ? top - 14 : top, z1]}
        color={P_SI}
        roughness={0.5}
      />
      {stage >= 1 && (
        <>
          <Block from={[-ACT, top - 14, z0]} to={[ACT, top, z1]} color={P_SI} roughness={0.5} />
          {[-1, 1].map((s) => (
            <Block
              key={s}
              from={[s < 0 ? -W / 2 : ACT, top - 14, z0]}
              to={[s < 0 ? -ACT : W / 2, top, z1]}
              color={OXIDE}
              roughness={0.25}
            />
          ))}
        </>
      )}
      {/* Gate oxide: the whole active area before the gate etch, then only under the gate. */}
      {stage === 2 && <Block from={[-ACT, top, z0]} to={[ACT, top + OX, z1]} color="#f7fbff" />}
      {stage >= 3 && (
        <>
          <Block from={[-GL, top, z0]} to={[GL, top + OX, z1]} color="#f7fbff" />
          <Block
            from={[-GL, top + OX, z0]}
            to={[GL, top + OX + POLY, z1]}
            color={POLY_SI}
            roughness={0.45}
            metalness={0.2}
          />
        </>
      )}
      {/* Source and drain, spacers. */}
      {stage >= 4 && (
        <>
          {[-1, 1].map((s) => (
            <group key={s}>
              <Block
                from={[s < 0 ? -ACT : GL - 1, top - SD_DEPTH, z0 - 0.05]}
                to={[s < 0 ? -GL + 1 : ACT, top + 0.05, z1 + 0.05]}
                color={N_SI}
                roughness={0.5}
              />
              <Block
                from={[s < 0 ? -GL - SPACER : GL, top + 0.05, z0]}
                to={[s < 0 ? -GL : GL + SPACER, top + OX + POLY - 3, z1]}
                color={NITRIDE}
              />
            </group>
          ))}
          {/* Inversion channel: a sheet of electrons just under the oxide. */}
          {on && (
            <Block
              from={[-GL + 1, top - 1.2, z0 - 0.1]}
              to={[GL - 1, top - 0.05, z1 + 0.1]}
              color="#3d9bff"
              glow={0.6 + strength * 1.6}
            />
          )}
        </>
      )}
      {/* Insulator, contacts. */}
      {stage >= 5 && (
        <>
          <Block
            from={[-W / 2, top, z0]}
            to={[W / 2, top + ILD, z1]}
            color={OXIDE}
            opacity={0.22}
          />
          {[-sx, sx].map((x) => (
            <mesh key={x} position={[x, top + ILD / 2, 0]}>
              <cylinderGeometry args={[4, 4, ILD, 24]} />
              <Material color={TUNGSTEN} metalness={1} roughness={0.35} />
            </mesh>
          ))}
          <mesh position={[0, top + OX + POLY + (ILD - OX - POLY) / 2, z0 + 10]}>
            <cylinderGeometry args={[4, 4, ILD - OX - POLY, 24]} />
            <Material color={TUNGSTEN} metalness={1} roughness={0.35} />
          </mesh>
        </>
      )}
      {/* Metal 1: source, gate and drain lines. */}
      {stage >= 6 && (
        <>
          {[-sx, sx].map((x) => (
            <RoundedBox key={x} size={[14, M1, D]} radius={1} position={[x, top + ILD + M1 / 2, 0]}>
              <Material preset="copper" />
            </RoundedBox>
          ))}
          <RoundedBox size={[12, M1, 22]} radius={1} position={[0, top + ILD + M1 / 2, z0 + 11]}>
            <Material preset="copper" />
          </RoundedBox>
          <Tag
            text="FONTE"
            width={14}
            height={4}
            position={[-sx, top + ILD + M1 + 0.1, 14]}
            rotation={[-Math.PI / 2, 0, 0]}
            color="#3a2416"
          />
          <Tag
            text="DRENO"
            width={14}
            height={4}
            position={[sx, top + ILD + M1 + 0.1, 14]}
            rotation={[-Math.PI / 2, 0, 0]}
            color="#3a2416"
          />
          <Tag
            text="PORTA"
            width={12}
            height={4}
            position={[0, top + ILD + M1 + 0.1, z0 + 11]}
            rotation={[-Math.PI / 2, 0, 0]}
            color="#3a2416"
          />
        </>
      )}
    </group>
  );
}
