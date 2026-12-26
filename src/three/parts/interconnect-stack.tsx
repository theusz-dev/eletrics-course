/**
 * The wiring above the transistors of a chip, blown up (lesson 35.7): a row
 * of transistor gates on the silicon, then layers of copper wires that
 * alternate direction (one layer runs along x, the next along z), joined by
 * vias. The wires get wider, thicker and farther apart as they go up: thin
 * local wires near the transistors, thick global wires for power and long
 * signals on top. The insulator between them is hidden so the wires show.
 * Real chips have 10 to 20 layers; `layers` draws from 2 to 8.
 */
import { Fragment } from 'react';
import { Material } from '../materials/Material';
import type { PartMeta, PartProps } from '../types';

export interface InterconnectStackProps {
  layers?: number;
  /** Show the insulator between the wires, as a translucent block. */
  insulator?: boolean;
}

const SIZE = 120;
const BASE = 14;

const read = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    layers: Math.round(Math.min(Math.max(Number(p.layers) || 6, 2), 8)),
    insulator: p.insulator === true,
  };
};

/** Width, thickness, pitch of layer k (model mm): each pair of layers is ~1,6× bigger. */
export function layerGeometry(k: number) {
  const f = 1.6 ** Math.floor(k / 2);
  return { w: 3 * f, t: 5 * f, pitch: 8 * f, gap: 5 * f };
}

/** Bottom height of every layer, stacked from the silicon up. */
function stackLevels(count: number) {
  const out: (ReturnType<typeof layerGeometry> & { k: number; y0: number })[] = [];
  for (let k = 0; k < count; k++) {
    const g = layerGeometry(k);
    const below = out[k - 1];
    const y0 = (below ? below.y0 + below.t : BASE) + g.gap;
    out.push({ k, y0, ...g });
  }
  return out;
}

export const meta: PartMeta = {
  id: 'interconnect-stack',
  label: 'Camadas de fios de um chip',
  category: 'semicondutores',
  summary:
    'A fiação de um chip, ampliada: camadas de fios de cobre que se cruzam, ligadas por vias, sobre os transistores. Os fios de baixo são finos e curtos; os de cima, grossos, levam a alimentação e os sinais de longe.',
  defaults: { layers: 6, insulator: false },
  controls: {
    layers: { kind: 'number', label: 'Camadas de metal', min: 2, max: 8, step: 1 },
    insulator: { kind: 'toggle', label: 'Mostrar o isolante' },
  },
  annotations: [
    { at: [-SIZE / 2 + 6, BASE / 2, SIZE / 2], text: 'Silício com os transistores' },
    { at: [0, BASE + 4, SIZE / 2 - 2], text: 'Metal 1: os fios mais finos' },
    { at: [SIZE / 2 - 10, BASE + 30, 0], text: 'Via: o "elevador" entre duas camadas' },
    { at: [0, BASE + 70, 0], text: 'Camadas de cima: fios grossos de alimentação' },
  ],
  describe: (props) => {
    const p = read(props);
    return `Corte ampliado da fiação de um chip com ${p.layers} camadas de fios de cobre sobre os transistores. Cada camada corre perpendicular à de baixo, e vias ligam uma camada à outra. Quanto mais alta a camada, mais grossos e espaçados são os fios.`;
  },
  view: [0.8, 0.6, 1],
  ground: 'nenhum',
  stage: { margin: 1.1 },
};

export default function InterconnectStack(props: InterconnectStackProps) {
  const p = read(props as PartProps);
  const h = SIZE / 2;
  const levels = stackLevels(p.layers);
  const last = levels.at(-1)!;
  const topY = last.y0 + last.t;
  return (
    <group>
      <mesh position={[0, BASE / 2, 0]}>
        <boxGeometry args={[SIZE, BASE, SIZE]} />
        <Material color="#d9837a" roughness={0.5} />
      </mesh>
      {/* Gates of the transistors, along z. */}
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} position={[-h + 6 + i * 10, BASE + 2, 0]}>
          <boxGeometry args={[2.5, 4, SIZE - 10]} />
          <Material color="#7d8590" metalness={0.7} roughness={0.35} />
        </mesh>
      ))}
      {levels.map(({ k, y0, w, t, pitch }) => {
        const n = Math.floor((SIZE - 8) / pitch);
        const along = k % 2 === 0 ? 'x' : 'z';
        return (
          <Fragment key={k}>
            {Array.from({ length: n }, (_, i) => {
              const c = -((n - 1) * pitch) / 2 + i * pitch;
              const len = SIZE - 6;
              return (
                <mesh key={i} position={along === 'x' ? [0, y0 + t / 2, c] : [c, y0 + t / 2, 0]}>
                  <boxGeometry args={along === 'x' ? [len, t, w] : [w, t, len]} />
                  <Material preset="copper" />
                </mesh>
              );
            })}
            {/* Vias down to the layer below, a few per layer. */}
            {k > 0 &&
              [-1, 0, 1].map((s) => {
                const prev = layerGeometry(k - 1);
                const vh = layerGeometry(k).gap;
                const x = s * pitch * 2;
                const z = s * prev.pitch;
                return (
                  <mesh key={`v${s}`} position={[x, y0 - vh / 2, z]}>
                    <boxGeometry args={[w * 0.8, vh, Math.min(w, prev.w) * 0.8]} />
                    <Material preset="copper" />
                  </mesh>
                );
              })}
          </Fragment>
        );
      })}
      {p.insulator && (
        <mesh position={[0, (BASE + topY) / 2 + 1, 0]} userData={{ noShadow: true }}>
          <boxGeometry args={[SIZE, topY - BASE + 2, SIZE]} />
          <Material color="#e9f2f7" transparent opacity={0.25} depthWrite={false} roughness={0.2} />
        </mesh>
      )}
    </group>
  );
}
