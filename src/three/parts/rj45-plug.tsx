/**
 * RJ45 (8P8C) plug crimped on a Cat5e/Cat6 cable, enlarged. Typical
 * dimensions of the common plug: 11,7 mm wide, about 6,6 mm tall without
 * the latch and 21 mm long, eight gold contacts at 1,02 mm pitch. The body
 * is clear polycarbonate, so the eight wires show inside in the order of
 * the chosen standard, pin 1 on the left with the contacts up and the
 * latch down. Behind, the cable jacket is held by the strain relief that
 * the crimping tool presses down.
 */
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import type { PartAnnotation, PartMeta, PartProps } from '../types';

export interface Rj45PlugProps {
  standard?: 'T568B' | 'T568A';
}

const BODY = { w: 11.7, h: 6.6, l: 21, y0: 1.6 };
const PITCH = 1.02;
const ORANGE = '#f08a24';
const GREEN = '#2e9e4f';
const BLUE = '#2f6fd6';
const BROWN = '#8a5a32';

/** Pin 1 to 8: [colour, striped]. */
const ORDER: Record<'T568B' | 'T568A', [string, boolean][]> = {
  T568B: [
    [ORANGE, true],
    [ORANGE, false],
    [GREEN, true],
    [BLUE, false],
    [BLUE, true],
    [GREEN, false],
    [BROWN, true],
    [BROWN, false],
  ],
  T568A: [
    [GREEN, true],
    [GREEN, false],
    [ORANGE, true],
    [BLUE, false],
    [BLUE, true],
    [ORANGE, false],
    [BROWN, true],
    [BROWN, false],
  ],
};

const resolve = (props: PartProps) => {
  const s = { ...meta.defaults, ...props }.standard;
  return { standard: s === 'T568A' ? ('T568A' as const) : ('T568B' as const) };
};

/** x of pin `i` (0 = pin 1), looking at the contacts from above with the cable towards you. */
const pinX = (i: number) => (i - 3.5) * PITCH;
const FRONT = BODY.l / 2;
const BACK = -BODY.l / 2;
const WIRE_Y = BODY.y0 + BODY.h * 0.55;

export const meta: PartMeta = {
  id: 'rj45-plug',
  label: 'Plugue RJ45 crimpado',
  category: 'conexoes',
  summary:
    'Plugue RJ45 (8P8C) de cabo de rede, ampliado: corpo transparente de 11,7 mm, oito contatos dourados a 1,02 mm e os oito fios coloridos na ordem T568B ou T568A.',
  defaults: { standard: 'T568B' },
  controls: {
    standard: {
      kind: 'select',
      label: 'Padrão de cores',
      options: [
        { value: 'T568B', label: 'T568B' },
        { value: 'T568A', label: 'T568A' },
      ],
    },
  },
  annotations: (props) => {
    const p = resolve(props);
    const list: PartAnnotation[] = [
      {
        at: [0, 0, 0],
        anchor: 'rj45-pin1',
        text: p.standard === 'T568B' ? 'Pino 1: branco-laranja' : 'Pino 1: branco-verde',
      },
      { at: [0, 0, 0], anchor: 'rj45-contatos', text: 'Contatos: lâminas que furam o isolamento' },
      { at: [0, 0, 0], anchor: 'rj45-trava', text: 'Trava que segura o plugue na porta' },
      { at: [0, 0, 0], anchor: 'rj45-alivio', text: 'Alívio de tração: prende a capa do cabo' },
      {
        at: [0, 0, 0],
        anchor: 'rj45-fios',
        text: 'Fios até o fundo, na ordem certa, antes de crimpar',
        exploded: true,
      },
    ];
    return list;
  },
  explode: true,
  cutaway: true,
  cut: { normal: [0, 1, 0], through: [0, WIRE_Y + 0.6, 0] },
  describe: (props) => {
    const p = resolve(props);
    return `Plugue RJ45 de plástico transparente na ponta de um cabo de rede azul. Pela parte de cima se veem oito contatos dourados e, dentro do corpo, oito fios coloridos lado a lado na ordem ${p.standard}: ${
      p.standard === 'T568B'
        ? 'branco-laranja, laranja, branco-verde, azul, branco-azul, verde, branco-marrom e marrom'
        : 'branco-verde, verde, branco-laranja, azul, branco-azul, laranja, branco-marrom e marrom'
    }. Embaixo, a trava de plástico.`;
  },
  view: [0.55, 0.75, 0.9],
};

function WireStripes({ color, x, z0, z1 }: { color: string; x: number; z0: number; z1: number }) {
  const rings = [];
  for (let z = z0 + 0.6; z < z1; z += 1.4) rings.push(z);
  return (
    <>
      {rings.map((z) => (
        <mesh key={z} position={[x, WIRE_Y, z]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.47, 0.47, 0.5, 12]} />
          <Material preset="pvc" color={color} />
        </mesh>
      ))}
    </>
  );
}

export default function Rj45Plug(props: Rj45PlugProps) {
  const p = resolve(props as PartProps);
  const wires = ORDER[p.standard];
  const wireZ0 = BACK + 4;
  const wireZ1 = FRONT - 1.2;
  const wireLen = wireZ1 - wireZ0;

  return (
    <group>
      <Explode offset={[0, 9, 6]}>
        {/* Clear body. */}
        <mesh position={[0, BODY.y0 + BODY.h / 2, 0]}>
          <boxGeometry args={[BODY.w, BODY.h, BODY.l]} />
          <Material preset="polycarbonate" clip thin />
        </mesh>
        {/* Latch, under the body. */}
        <mesh position={[0, BODY.y0 / 2 + 0.1, 2]} rotation={[-0.12, 0, 0]}>
          <boxGeometry args={[6.2, 0.7, 13]} />
          <Material preset="polycarbonate" />
        </mesh>
        {/* Gold contacts on top, at the front. */}
        {wires.map((_, i) => (
          <mesh key={i} position={[pinX(i), BODY.y0 + BODY.h - 0.9, FRONT - 2.6]}>
            <boxGeometry args={[0.3, 1.8, 3.4]} />
            <Material preset="gold" />
          </mesh>
        ))}
        {/* Strain relief wedge. */}
        <mesh position={[0, BODY.y0 + BODY.h - 0.6, BACK + 3]}>
          <boxGeometry args={[7, 1.2, 3]} />
          <Material preset="polycarbonate" />
        </mesh>
        <Anchor name="rj45-contatos" position={[pinX(5), BODY.y0 + BODY.h + 0.2, FRONT - 2.6]} />
        <Anchor name="rj45-trava" position={[0, 0.4, 6]} />
        <Anchor name="rj45-alivio" position={[3.5, BODY.y0 + BODY.h, BACK + 3]} />
      </Explode>
      {/* The eight wires. */}
      {wires.map(([color, striped], i) => (
        <group key={i}>
          <mesh position={[pinX(i), WIRE_Y, wireZ0 + wireLen / 2]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.45, 0.45, wireLen, 12]} />
            <Material preset="pvc" color={striped ? '#f2f2ee' : color} />
          </mesh>
          {striped && <WireStripes color={color} x={pinX(i)} z0={wireZ0} z1={wireZ1} />}
          {/* Copper end. */}
          <mesh position={[pinX(i), WIRE_Y, wireZ1 + 0.1]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.25, 0.25, 0.25, 10]} />
            <Material preset="copper" />
          </mesh>
        </group>
      ))}
      <Anchor name="rj45-pin1" position={[pinX(0), WIRE_Y + 0.6, FRONT - 6]} />
      <Anchor name="rj45-fios" position={[pinX(7), WIRE_Y + 0.6, 0]} />
      {/* Cable jacket. */}
      <mesh position={[0, WIRE_Y, BACK - 6 + 5]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[2.9, 2.9, 22, 28]} />
        <Material preset="pvc" color="#3f78c9" roughness={0.55} />
      </mesh>
    </group>
  );
}
