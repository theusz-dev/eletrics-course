/**
 * Flat FTTH drop cable, enlarged: the black cable that goes from the box
 * on the pole to the house. Typical construction: a 2 × 3 mm jacket with a
 * V notch on each face to open it, two fiber-reinforced plastic (FRP) rods
 * of 0,5 mm that take the pull, and one fiber in the middle. The fiber is
 * 250 µm with its acrylate coating and 125 µm of glass (the cladding)
 * once stripped; the core, 9 µm in single-mode fiber, is too thin to see
 * here and is marked by an annotation.
 */
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import type { PartMeta, PartProps } from '../types';

export interface FiberDropCableProps {
  stripped?: boolean;
}

const JACKET = { w: 3, h: 2, len: 18 };
const Y = JACKET.h / 2;

const resolve = (props: PartProps) => ({
  stripped: Boolean({ ...meta.defaults, ...props }.stripped),
});

export const meta: PartMeta = {
  id: 'fiber-drop-cable',
  label: 'Cabo drop de fibra óptica',
  category: 'conexoes',
  summary:
    'Cabo drop plano de 2 × 3 mm, ampliado: capa preta com sulcos para abrir, dois tirantes de plástico reforçado que aguentam a tração e uma fibra de vidro de 250 µm no meio.',
  defaults: { stripped: true },
  controls: { stripped: { kind: 'toggle', label: 'Ponta decapada' } },
  annotations: (props) => {
    const p = resolve(props);
    const list = [
      {
        at: [0, 0, 0] as [number, number, number],
        anchor: 'drop-capa',
        text: 'Capa preta, resistente ao sol, com sulco para abrir',
      },
      {
        at: [0, 0, 0] as [number, number, number],
        anchor: 'drop-frp',
        text: 'Tirantes de FRP (0,5 mm): aguentam a tração do vão',
      },
    ];
    if (p.stripped)
      list.push(
        { at: [0, 0, 0], anchor: 'drop-acrilato', text: 'Fibra com acrilato: 250 µm' },
        {
          at: [0, 0, 0],
          anchor: 'drop-vidro',
          text: 'Vidro (casca) de 125 µm; o núcleo de 9 µm fica no centro',
        },
      );
    return list;
  },
  explode: true,
  cutaway: true,
  cut: { normal: [0, 1, 0], through: [0, Y, 0] },
  describe: (props) =>
    [
      'Pedaço de cabo drop plano e preto, de 3 mm de largura por 2 mm de altura, com um sulco em V em cima e embaixo.',
      'Dentro, dois tirantes amarelados de plástico reforçado nas laterais e uma fibra fina no centro.',
      resolve(props).stripped
        ? 'Na ponta, a capa foi retirada: a fibra sai com o revestimento de acrilato e, mais adiante, só o vidro transparente, mais fino que um fio de cabelo.'
        : '',
    ]
      .filter(Boolean)
      .join(' '),
  view: [0.6, 0.6, 0.8],
  ground: 'nenhum',
};

export default function FiberDropCable(props: FiberDropCableProps) {
  const p = resolve(props as PartProps);
  const jacketLen = p.stripped ? JACKET.len - 6 : JACKET.len;
  const jz = -(JACKET.len - jacketLen) / 2;
  const front = jz + jacketLen / 2;

  return (
    <group>
      <Explode offset={[0, 3, 0]}>
        {/* Jacket, split in the two halves the notches separate. */}
        {[1, -1].map((s) => (
          <mesh key={s} position={[0, Y + (s * JACKET.h) / 4, jz]}>
            <boxGeometry args={[JACKET.w, JACKET.h / 2 - 0.05, jacketLen]} />
            <Material preset="pbtBlack" roughness={0.7} clip cutColor="#1b1b1d" />
          </mesh>
        ))}
        <Anchor name="drop-capa" position={[-JACKET.w / 2, JACKET.h, jz - 3]} />
      </Explode>
      {/* FRP rods. */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 1.05, Y, jz]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.25, 0.25, jacketLen, 16]} />
          <Material color="#d8c27a" roughness={0.5} metalness={0} />
        </mesh>
      ))}
      <Anchor name="drop-frp" position={[1.05, Y + 0.3, jz + jacketLen / 2 - 1]} />
      {/* Fiber: 250 µm coating, then 125 µm glass. */}
      <mesh position={[0, Y, jz + (p.stripped ? 1.5 : 0)]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.125, 0.125, jacketLen + (p.stripped ? 3 : 0), 16]} />
        <Material color="#e9e4d4" roughness={0.4} metalness={0} />
      </mesh>
      {p.stripped && (
        <>
          <mesh position={[0, Y, front + 3 + 1.5]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.0625, 0.0625, 3, 12]} />
            <Material preset="glass" />
          </mesh>
          <Anchor name="drop-acrilato" position={[0, Y + 0.15, front + 1.5]} />
          <Anchor name="drop-vidro" position={[0, Y + 0.1, front + 4]} />
        </>
      )}
    </group>
  );
}
