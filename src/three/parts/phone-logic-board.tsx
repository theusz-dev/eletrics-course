/**
 * The study board of module 27 in 3D: a generic phone logic board,
 * 70 × 38 × 0,8 mm, with the same parts and positions as the board map of
 * the lessons (`src/lessons/m27/placa.ts`). Black-blue solder mask, tin
 * shields over the processor area, BGA chips, 0402 and 0603 capacitors,
 * moulded power inductors and board-to-board connectors.
 *
 * `shields: false` takes the covers off (the frame stays soldered);
 * `line` lights every part on one power line; `corrosion` paints the crust
 * of a board that got wet next to the battery and button connectors.
 */
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import type { PartAnnotation, PartMeta, PartProps, Vec3 } from '../types';
import { BOARD, NETS, PARTS, type BoardPart, type NetId } from '../../lessons/m27/placa';

export interface PhoneLogicBoardProps {
  shields?: boolean;
  /** A power line to light up, or '' for none. */
  line?: string;
  corrosion?: boolean;
}

const T = 0.8;
const SHIELD = { x0: 19, y0: 6, x1: 65, y1: 29, h: 1.3 };

const to3 = ([x, y]: [number, number], up = 0): Vec3 => [
  x - BOARD.width / 2,
  T + up,
  y - BOARD.height / 2,
];

const HEIGHT: Record<BoardPart['kind'], number> = {
  ic: 0.75,
  conector: 0.9,
  capacitor: 0.5,
  bobina: 1,
  resistor: 0.25,
  filtro: 0.5,
};

const LINES = (Object.keys(NETS) as NetId[]).filter((n) => NETS[n].rail);

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  const line = LINES.includes(p.line as NetId) ? (p.line as NetId) : undefined;
  return { shields: p.shields !== false, line, corrosion: Boolean(p.corrosion) };
};

export const meta: PartMeta = {
  id: 'phone-logic-board',
  label: 'Placa de celular (placa do curso)',
  category: 'placas',
  summary:
    'Placa lógica genérica de celular, a mesma do mapa das aulas do módulo 27: USB-C, carregador, conector da bateria, PMIC e bobinas, processador, memória, driver da luz de fundo e amplificador de RF, com as blindagens.',
  defaults: { shields: true, line: '', corrosion: false },
  controls: {
    shields: { kind: 'toggle', label: 'Blindagens' },
    line: {
      kind: 'select',
      label: 'Destacar a linha',
      options: [{ value: '', label: 'Nenhuma' }, ...LINES.map((n) => ({ value: n, label: n }))],
    },
    corrosion: { kind: 'toggle', label: 'Corrosão de água' },
  },
  annotations: (props) => {
    const p = resolve(props);
    const named = ['U1', 'U4', 'U3', 'J1', 'J2', 'J3', 'U5', 'L2'];
    const list: PartAnnotation[] = named.map((ref) => {
      const part = PARTS.find((q) => q.ref === ref)!;
      return { at: [0, 0, 0], anchor: `lb-${ref}`, text: `${ref}: ${part.name}` };
    });
    if (p.shields)
      list.push({
        at: [0, 0, 0],
        anchor: 'lb-shield',
        text: 'Blindagem de metal: sai com ar quente ou abre por cima',
        exploded: true,
      });
    if (p.corrosion)
      list.push({
        at: [0, 0, 0],
        anchor: 'lb-corrosion',
        text: 'Corrosão entre os pinos do conector',
      });
    return list;
  },
  explode: true,
  describe: (props) => {
    const p = resolve(props);
    return [
      `Placa lógica de celular de ${BOARD.width} × ${BOARD.height} mm, com máscara azul quase preta.`,
      'À esquerda, o conector USB-C, a proteção de entrada e o carregador; embaixo, o conector da bateria. No meio, o PMIC com três bobinas e, ao lado, o processador com a memória RAM empilhada. À direita, a memória de armazenamento, o driver da luz de fundo e o amplificador de RF; em cima, o conector da tela.',
      p.shields
        ? 'Blindagens de metal cobrem o processador e o PMIC.'
        : 'As blindagens foram retiradas.',
      p.line ? `As peças da linha ${p.line} estão destacadas.` : '',
      p.corrosion ? 'Há corrosão verde e branca nos conectores da bateria e dos botões.' : '',
    ]
      .filter(Boolean)
      .join(' ');
  },
  view: [0.25, 1.3, 0.85],
};

function color(part: BoardPart): {
  preset?: 'epoxyBlack' | 'ceramicTan' | 'ferrite' | 'absBlack';
  color: string;
} {
  switch (part.kind) {
    case 'capacitor':
      return { preset: 'ceramicTan', color: '#b89a6a' };
    case 'bobina':
      return { preset: 'ferrite', color: '#45494e' };
    case 'conector':
      return { preset: 'absBlack', color: part.ref === 'J1' ? '#c9cdd1' : '#1b1c1e' };
    default:
      return { preset: 'epoxyBlack', color: '#1d1f22' };
  }
}

function BoardPartMesh({ part, lit }: { part: BoardPart; lit: boolean }) {
  const h = part.ref === 'U1' ? 1 : HEIGHT[part.kind];
  const [w, d] = part.size;
  const c = color(part);
  const metal = part.ref === 'J1';
  return (
    <group position={to3(part.at)}>
      <mesh position={[0, h / 2, 0]}>
        <boxGeometry args={[w, h, d]} />
        {metal ? (
          <Material preset="steel" color="#c9cdd1" />
        ) : (
          <Material
            {...(c.preset ? { preset: c.preset } : {})}
            color={c.color}
            emissive={lit ? '#ffcf3a' : '#000000'}
            emissiveIntensity={lit ? 0.55 : 0}
          />
        )}
      </mesh>
      {part.kind === 'capacitor' &&
        [-1, 1].map((s) => (
          <mesh key={s} position={[s * w * 0.4, h / 2, 0]}>
            <boxGeometry args={[w * 0.22, h + 0.02, d + 0.02]} />
            <Material preset="tin" />
          </mesh>
        ))}
      {part.kind === 'conector' && !metal && (
        <mesh position={[0, h + 0.01, 0]}>
          <boxGeometry args={[w * 0.9, 0.03, d * 0.35]} />
          <Material preset="gold" />
        </mesh>
      )}
      <Anchor name={`lb-${part.ref}`} position={[0, h + 0.3, 0]} />
    </group>
  );
}

export default function PhoneLogicBoard(props: PhoneLogicBoardProps) {
  const p = resolve(props as PartProps);
  const sw = SHIELD.x1 - SHIELD.x0;
  const sd = SHIELD.y1 - SHIELD.y0;
  const center = to3([(SHIELD.x0 + SHIELD.x1) / 2, (SHIELD.y0 + SHIELD.y1) / 2]);
  return (
    <group>
      <mesh position={[0, T / 2, 0]}>
        <boxGeometry args={[BOARD.width, T, BOARD.height]} />
        <Material preset="solderMaskBlue" color="#14313a" />
      </mesh>
      {/* Gold screw pads. */}
      {(
        [
          [1.2, 1.2],
          [BOARD.width - 1.2, BOARD.height - 1.2],
          [BOARD.width - 1.2, 1.2],
        ] as [number, number][]
      ).map((at) => (
        <mesh key={at.join()} position={to3(at, 0.005)} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.8, 1.4, 24]} />
          <Material preset="gold" />
        </mesh>
      ))}
      {PARTS.map((part) => (
        <BoardPartMesh
          key={part.ref}
          part={part}
          lit={p.line !== undefined && Object.values(part.pins).includes(p.line)}
        />
      ))}
      {/* Shield frame stays soldered; the lid comes off. */}
      {(
        [
          [sw, 0.25, center[2] - sd / 2],
          [sw, 0.25, center[2] + sd / 2],
        ] as Vec3[]
      ).map(([w, d, z]) => (
        <mesh key={z} position={[center[0], T + SHIELD.h / 2, z]}>
          <boxGeometry args={[w, SHIELD.h, d]} />
          <Material preset="tin" color="#c2c6c9" />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[center[0] + (s * sw) / 2, T + SHIELD.h / 2, center[2]]}>
          <boxGeometry args={[0.25, SHIELD.h, sd]} />
          <Material preset="tin" color="#c2c6c9" />
        </mesh>
      ))}
      {p.shields && (
        <Explode offset={[0, 12, 0]}>
          <mesh position={[center[0], T + SHIELD.h + 0.06, center[2]]}>
            <boxGeometry args={[sw + 0.4, 0.12, sd + 0.4]} />
            <Material preset="tin" color="#c8cccf" roughness={0.3} />
          </mesh>
          <Anchor name="lb-shield" position={[center[0] + sw / 2, T + SHIELD.h + 0.2, center[2]]} />
        </Explode>
      )}
      {p.corrosion && (
        <group>
          {(
            [
              [16, 33.5, 5.5],
              [67.2, 13, 3.2],
              [12, 31, 2.5],
            ] as [number, number, number][]
          ).map(([x, y, r]) => (
            <mesh key={`${x}-${y}`} position={to3([x, y], 0.02)} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[r, 28]} />
              <Material color="#62a77c" roughness={1} transparent opacity={0.8} />
            </mesh>
          ))}
          <Anchor name="lb-corrosion" position={to3([16, 33.5], 1.2)} />
        </group>
      )}
    </group>
  );
}
