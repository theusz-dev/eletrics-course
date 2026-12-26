/**
 * Three generations of the chip transistor, blown up (lesson 35.8): the
 * planar transistor (gate on top of a flat channel), the FinFET (gate
 * wrapped around three sides of a thin silicon fin, from 2011) and the
 * gate-all-around transistor (stacked silicon sheets with the gate on all
 * four sides, from 2022). The more of the channel the gate surrounds, the
 * better it can switch the transistor off. Proportions are a drawing:
 * typical fins are 5 nm to 7 nm wide and about 50 nm tall.
 */
import { Material } from '../materials/Material';
import type { PartMeta, PartProps, Vec3 } from '../types';

export interface FinfetProps {
  kind?: 'planar' | 'finfet' | 'gaa';
}

const P_SI = '#d9837a';
const N_SI = '#5f8fe0';
const OXIDE = '#eef3f6';
const HIGHK = '#f2d36b';
const GATE = '#7d8590';

const LEN = 120; // x: source → drain
const DEPTH = 70; // z
const BASE = 24;
const GATE_L = 22;

const KINDS = {
  planar: 'transistor plano',
  finfet: 'FinFET',
  gaa: 'transistor de porta envolvente (folhas empilhadas)',
} as const;

const read = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  const kind = String(p.kind);
  return { kind: (kind in KINDS ? kind : 'finfet') as keyof typeof KINDS };
};

export const meta: PartMeta = {
  id: 'finfet',
  label: 'Transistor plano, FinFET e porta envolvente',
  category: 'semicondutores',
  summary:
    'As três gerações do transistor dos chips, ampliadas: o plano, com a porta só por cima do canal; o FinFET, com a porta abraçando uma aleta de silício por três lados; e o de porta envolvente, com folhas de silício empilhadas e a porta por todos os lados.',
  defaults: { kind: 'finfet' },
  controls: {
    kind: {
      kind: 'select',
      label: 'Geração',
      options: [
        { value: 'planar', label: 'Plano (até ~2011)' },
        { value: 'finfet', label: 'FinFET (de 2011)' },
        { value: 'gaa', label: 'Porta envolvente (de 2022)' },
      ],
    },
  },
  annotations: [
    { at: [-LEN / 2 + 14, BASE + 14, 0], text: 'Fonte' },
    { at: [LEN / 2 - 14, BASE + 14, 0], text: 'Dreno' },
    { at: [0, BASE + 48, 0], text: 'Porta de metal' },
    { at: [0, BASE + 20, DEPTH / 2 - 6], text: 'Canal de silício, cercado pela porta' },
    { at: [-LEN / 2 + 10, BASE * 0.5, DEPTH / 2], text: 'Silício do wafer' },
  ],
  describe: (props) => {
    const { kind } = read(props);
    const how = {
      planar: 'A porta fica só por cima de um canal plano, na superfície do silício.',
      finfet:
        'O canal é uma aleta fina de silício em pé, e a porta a abraça pelos dois lados e por cima.',
      gaa: 'O canal são três folhas finas de silício empilhadas, e a porta as envolve por todos os lados.',
    }[kind];
    return `Ampliação de um ${KINDS[kind]}, em corte. ${how} Quanto mais a porta cerca o canal, melhor ela consegue desligar o transistor.`;
  },
  view: [0.75, 0.55, 1],
  ground: 'nenhum',
  stage: { margin: 1.12 },
};

function Box({
  from,
  to,
  color,
  rough = 0.5,
  metal = 0,
  opacity,
}: {
  from: Vec3;
  to: Vec3;
  color: string;
  rough?: number;
  metal?: number;
  opacity?: number;
}) {
  return (
    <mesh position={[(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2]}>
      <boxGeometry args={[to[0] - from[0], to[1] - from[1], to[2] - from[2]]} />
      <Material
        color={color}
        roughness={rough}
        metalness={metal}
        transparent={opacity !== undefined}
        opacity={opacity ?? 1}
        depthWrite={opacity === undefined}
      />
    </mesh>
  );
}

export default function Finfet(props: FinfetProps) {
  const { kind } = read(props as PartProps);
  const hz = DEPTH / 2;
  const g = GATE_L / 2;

  if (kind === 'planar') {
    return (
      <group>
        <Box from={[-LEN / 2, 0, -hz]} to={[LEN / 2, BASE + 14, hz]} color={P_SI} />
        {[-1, 1].map((s) => (
          <Box
            key={s}
            from={[s < 0 ? -LEN / 2 + 6 : g, BASE + 4, -hz + 8]}
            to={[s < 0 ? -g : LEN / 2 - 6, BASE + 14.05, hz - 8]}
            color={N_SI}
          />
        ))}
        <Box from={[-g, BASE + 14, -hz + 4]} to={[g, BASE + 16, hz - 4]} color={HIGHK} />
        <Box
          from={[-g, BASE + 16, -hz + 4]}
          to={[g, BASE + 40, hz - 4]}
          color={GATE}
          rough={0.35}
          metal={0.8}
        />
      </group>
    );
  }

  // Fin (finfet) or sheets (gaa) running from source to drain.
  const finW = 12;
  const finTop = BASE + 40;
  const sheets = kind === 'gaa' ? [BASE + 10, BASE + 22, BASE + 34] : [];
  return (
    <group>
      <Box from={[-LEN / 2, 0, -hz]} to={[LEN / 2, BASE, hz]} color={P_SI} />
      {/* Shallow oxide on both sides of the fin. */}
      {[-1, 1].map((s) => (
        <Box
          key={s}
          from={[-LEN / 2, BASE, s < 0 ? -hz : finW / 2]}
          to={[LEN / 2, BASE + 6, s < 0 ? -finW / 2 : hz]}
          color={OXIDE}
          rough={0.25}
        />
      ))}
      {/* Source and drain blocks at the ends. */}
      {[-1, 1].map((s) => (
        <Box
          key={s}
          from={[s < 0 ? -LEN / 2 : g + 4, BASE, -finW / 2 - 3]}
          to={[s < 0 ? -g - 4 : LEN / 2, finTop + 2, finW / 2 + 3]}
          color={N_SI}
        />
      ))}
      {kind === 'finfet' ? (
        <>
          <Box from={[-g - 4, BASE, -finW / 2]} to={[g + 4, finTop, finW / 2]} color={P_SI} />
          {/* Gate wrapped over the fin: high-k liner and metal, cut open at the front. */}
          <Box from={[-g, BASE + 6, -finW / 2 - 2]} to={[g, finTop + 2, -finW / 2]} color={HIGHK} />
          <Box
            from={[-g, finTop, -finW / 2 - 2]}
            to={[g, finTop + 2, finW / 2 + 2]}
            color={HIGHK}
          />
          <Box
            from={[-g, BASE + 6, -hz + 6]}
            to={[g, finTop + 14, -finW / 2 - 2]}
            color={GATE}
            rough={0.35}
            metal={0.8}
          />
          <Box
            from={[-g, finTop + 2, -finW / 2 - 2]}
            to={[g, finTop + 14, finW / 2 + 2]}
            color={GATE}
            rough={0.35}
            metal={0.8}
          />
          <Box
            from={[-g, BASE + 6, finW / 2 + 2]}
            to={[g, finTop + 14, hz - 6]}
            color={GATE}
            rough={0.35}
            metal={0.8}
            opacity={0.35}
          />
        </>
      ) : (
        <>
          {sheets.map((y) => (
            <group key={y}>
              <Box
                from={[-g - 4, y, -finW / 2 - 4]}
                to={[g + 4, y + 5, finW / 2 + 4]}
                color={P_SI}
              />
              <Box
                from={[-g, y - 1, -finW / 2 - 5]}
                to={[g, y + 6, finW / 2 + 5]}
                color={HIGHK}
                opacity={0.55}
              />
            </group>
          ))}
          <Box
            from={[-g, BASE + 6, -hz + 6]}
            to={[g, finTop + 14, 0]}
            color={GATE}
            rough={0.35}
            metal={0.8}
          />
          <Box
            from={[-g, BASE + 6, 0]}
            to={[g, finTop + 14, hz - 6]}
            color={GATE}
            rough={0.35}
            metal={0.8}
            opacity={0.3}
          />
        </>
      )}
    </group>
  );
}
