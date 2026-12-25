/**
 * One pixel of an active-matrix LCD, magnified about 1.000 times (lessons
 * 34.3 and 34.4): from the bottom, the backlight, the rear polarizer, the
 * glass with a thin-film transistor and a transparent electrode for each
 * subpixel, the liquid crystal, the glass with the red, green and blue
 * filters and the black matrix, and the front polarizer. The molecules of
 * each subpixel twist 90° from glass to glass with no voltage and stand up
 * as the voltage grows; the light that leaves each subpixel follows. The
 * layers are a diagram: in a real screen the liquid crystal is a few
 * micrometres thick and the pixel a fraction of a millimetre wide.
 */
import { CapsuleGeometry } from 'three';
import { formatNumber } from '../core/format';
import { Anchor, Explode } from '../core/view';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta, PartProps, Vec3 } from '../types';
import { Instances, level, LightColumn, Slab } from './_display-kit';

export interface LcdPixelProps {
  /** Light of the red subpixel (0 to 1). */
  red?: number;
  green?: number;
  blue?: number;
  /** Backlight on. */
  backlight?: boolean;
}

const SUB = 30;
const DEPTH = 90;
const W = 3 * SUB + 6;
const COLORS = ['#ff3b30', '#34c759', '#2f6bff'] as const;
const NAMES = ['vermelho', 'verde', 'azul'];
const LC = { y0: 17, y1: 31 };

const read = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    rgb: [level(p.red, 1), level(p.green, 0.6), level(p.blue, 0.1)] as const,
    backlight: p.backlight !== false,
  };
};

export const meta: PartMeta = {
  id: 'lcd-pixel',
  label: 'Pixel de LCD ampliado',
  category: 'saidas',
  summary:
    'Um pixel de tela LCD de matriz ativa, ampliado: luz de fundo, polarizadores, transistores de filme fino, eletrodos, cristal líquido e filtros vermelho, verde e azul.',
  defaults: { red: 1, green: 0.6, blue: 0.1, backlight: true },
  controls: {
    red: { kind: 'number', label: 'Luz do subpixel vermelho', min: 0, max: 1, step: 0.05 },
    green: { kind: 'number', label: 'Luz do subpixel verde', min: 0, max: 1, step: 0.05 },
    blue: { kind: 'number', label: 'Luz do subpixel azul', min: 0, max: 1, step: 0.05 },
    backlight: { kind: 'toggle', label: 'Luz de fundo acesa' },
  },
  annotations: [
    {
      at: [0, 0, 0],
      anchor: 'lcd-backlight',
      text: 'Luz de fundo: luz branca que entra por baixo',
    },
    {
      at: [0, 0, 0],
      anchor: 'lcd-pol-rear',
      text: 'Polarizador de trás: só passa uma direção de vibração',
    },
    { at: [0, 0, 0], anchor: 'lcd-tft', text: 'Transistor de filme fino (TFT) de cada subpixel' },
    { at: [0, 0, 0], anchor: 'lcd-ito', text: 'Eletrodo transparente do subpixel' },
    {
      at: [0, 0, 0],
      anchor: 'lcd-lc',
      text: 'Cristal líquido: moléculas que giram ou ficam em pé',
    },
    { at: [0, 0, 0], anchor: 'lcd-filter', text: 'Filtros de cor e matriz preta' },
    {
      at: [0, 0, 0],
      anchor: 'lcd-pol-front',
      text: 'Polarizador da frente, cruzado com o de trás',
    },
    {
      at: [0, 0, 0],
      anchor: 'lcd-lines',
      text: 'Linha de varredura (gate) e linhas de dados',
      exploded: true,
    },
  ],
  explode: true,
  describe: (props) => {
    const p = read(props);
    const parts = p.rgb.map((v, i) => `${NAMES[i]} a ${formatNumber(Math.round(v * 100), 3)} %`);
    return `Pixel de LCD ampliado com os três subpixels: ${parts.join(', ')}. Onde o subpixel está aceso, as moléculas giram 90° de um vidro ao outro; onde está apagado, a tensão deixa as moléculas em pé e a luz não passa pelo polarizador da frente.${p.backlight ? '' : ' A luz de fundo está apagada: a imagem quase some.'}`;
  },
  view: [0.75, 0.75, 1.05],
  ground: 'nenhum',
  stage: { margin: 1.15 },
};

/** Molecule directions in one subpixel: 3 × 6 per layer, 5 layers from glass to glass. */
function molecules(cx: number, light: number) {
  const f = 1 - light; // how upright: the voltage that darkens the subpixel stands them up
  const items: { at: Vec3; dir: Vec3 }[] = [];
  for (let k = 0; k < 5; k++) {
    const y = LC.y0 + 1.6 + k * ((LC.y1 - LC.y0 - 3.2) / 4);
    const theta = (((1 - f) * 90 * k) / 4) * (Math.PI / 180);
    const flat = 1 - f;
    const dir: Vec3 = [flat * Math.cos(theta), Math.max(f, 0.02), flat * Math.sin(theta)];
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 6; j++) items.push({ at: [cx - 9 + i * 9, y, -37.5 + j * 15], dir });
  }
  return items;
}

export default function LcdPixel(props: LcdPixelProps) {
  const p = read(props as PartProps);
  const rod = useDisposable(() => new CapsuleGeometry(1.1, 5.2, 4, 10), []);
  const sx = (i: number) => (i - 1) * SUB;
  const lit = p.backlight ? 1 : 0.03;

  return (
    <group>
      {/* Backlight and rear polarizer. */}
      <Explode offset={[0, -38, 0]}>
        <Slab
          size={[W, DEPTH + 6]}
          y0={0}
          y1={6}
          color="#f4f6ff"
          glow={['#ffffff', 0.004 * lit]}
          roughness={0.6}
        />
        <Anchor name="lcd-backlight" position={[W / 2, 3, 20]} />
      </Explode>
      <Explode offset={[0, -24, 0]}>
        <Slab size={[W, DEPTH + 6]} y0={7.5} y1={8.5} color="#3a3d44" opacity={0.55} />
        <Anchor name="lcd-pol-rear" position={[W / 2, 8, 30]} />
      </Explode>

      {/* TFT glass: electrodes, transistors and the gate and data lines. */}
      <Explode offset={[0, -10, 0]}>
        <Slab
          size={[W, DEPTH + 6]}
          y0={10}
          y1={15.6}
          color="#dfe9ee"
          opacity={0.3}
          roughness={0.05}
        />
        {[0, 1, 2].map((i) => (
          <group key={i}>
            <Slab
              size={[SUB - 6, DEPTH - 14]}
              y0={15.6}
              y1={16.1}
              x={sx(i)}
              z={4}
              color="#b8d4e6"
              opacity={0.55}
              roughness={0.1}
            />
            <Slab
              size={[5, 5]}
              y0={15.6}
              y1={17}
              x={sx(i) - SUB / 2 + 5}
              z={-DEPTH / 2 + 5}
              color="#2b2b30"
              roughness={0.5}
            />
          </group>
        ))}
        <Slab
          size={[W, 2]}
          y0={15.6}
          y1={16.4}
          z={-DEPTH / 2 + 1.5}
          color="#c9ccd2"
          metalness={0.9}
          roughness={0.3}
        />
        {[0, 1, 2, 3].map((i) => (
          <Slab
            key={i}
            size={[1.6, DEPTH]}
            y0={15.6}
            y1={16.4}
            x={-1.5 * SUB + i * SUB}
            color="#c9ccd2"
            metalness={0.9}
            roughness={0.3}
          />
        ))}
        <Anchor name="lcd-tft" position={[sx(0) - SUB / 2 + 5, 17, -DEPTH / 2 + 5]} />
        <Anchor name="lcd-ito" position={[sx(2), 16, 30]} />
        <Anchor name="lcd-lines" position={[-1.5 * SUB, 16, 20]} />
      </Explode>

      {/* Liquid crystal. */}
      {[0, 1, 2].map((i) => (
        <Instances
          key={i}
          geometry={rod}
          items={molecules(sx(i), p.rgb[i]!)}
          color="#f0c95a"
          roughness={0.35}
        />
      ))}
      <Slab
        size={[W, DEPTH + 6]}
        y0={LC.y0}
        y1={LC.y1}
        color="#fff6d8"
        opacity={0.08}
        roughness={0.1}
      />
      <Anchor name="lcd-lc" position={[W / 2, (LC.y0 + LC.y1) / 2, -20]} />

      {/* Colour-filter glass and front polarizer. */}
      <Explode offset={[0, 12, 0]}>
        {[0, 1, 2].map((i) => (
          <Slab
            key={i}
            size={[SUB - 4, DEPTH - 4]}
            y0={31.5}
            y1={33}
            x={sx(i)}
            color={COLORS[i]!}
            opacity={0.75}
            roughness={0.2}
          />
        ))}
        <Slab size={[W, 2]} y0={31.5} y1={33} z={-DEPTH / 2 + 1} color="#111214" />
        <Slab size={[W, 2]} y0={31.5} y1={33} z={DEPTH / 2 - 1} color="#111214" />
        {[0, 1, 2, 3].map((i) => (
          <Slab
            key={i}
            size={[4, DEPTH]}
            y0={31.5}
            y1={33}
            x={-1.5 * SUB + i * SUB}
            color="#111214"
          />
        ))}
        <Slab
          size={[W, DEPTH + 6]}
          y0={33}
          y1={38}
          color="#dfe9ee"
          opacity={0.25}
          roughness={0.05}
        />
        <Anchor name="lcd-filter" position={[sx(1), 33, DEPTH / 2]} />
      </Explode>
      <Explode offset={[0, 24, 0]}>
        <Slab size={[W, DEPTH + 6]} y0={39} y1={40} color="#3a3d44" opacity={0.5} />
        {[0, 1, 2].map((i) => (
          <LightColumn
            key={i}
            x={sx(i)}
            y={40}
            size={[SUB - 6, DEPTH - 10]}
            height={26}
            color={COLORS[i]!}
            amount={p.rgb[i]! * lit}
          />
        ))}
        <Anchor name="lcd-pol-front" position={[-W / 2, 40, 30]} />
      </Explode>
    </group>
  );
}
