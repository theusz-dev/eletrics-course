/**
 * One pixel of an AMOLED screen, magnified about 1.000 times (lesson 34.6):
 * from the bottom, the flexible plastic substrate, the backplane with the
 * thin-film transistors, a reflective anode for each subpixel inside the
 * wells of the pixel-defining layer, the organic layers (hole transport,
 * emissive layer of each colour, electron transport), the common cathode,
 * the thin-film encapsulation and the polarizer with the cover glass. The
 * blue subpixel is larger because the blue material is the least efficient
 * and ages fastest. The layers are a diagram: the whole organic stack is
 * about a tenth of a micrometre thick.
 */
import { formatNumber } from '../core/format';
import { Anchor, Explode } from '../core/view';
import type { PartMeta, PartProps } from '../types';
import { level, LightColumn, Slab } from './_display-kit';

export interface OledPixelProps {
  red?: number;
  green?: number;
  blue?: number;
}

const DEPTH = 80;
const W = 96;
/** Width and centre (x) of the red, green and blue subpixels. */
const SUBS = [
  { w: 20, x: -32, color: '#ff3b30' },
  { w: 18, x: -8, color: '#34c759' },
  { w: 30, x: 23, color: '#2f6bff' },
] as const;
const NAMES = ['vermelho', 'verde', 'azul'];
const WELL = DEPTH - 16;

const read = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return [level(p.red, 1), level(p.green, 0.6), level(p.blue, 0.35)] as const;
};

export const meta: PartMeta = {
  id: 'oled-pixel',
  label: 'Pixel de OLED ampliado',
  category: 'saidas',
  summary:
    'Um pixel de tela OLED, ampliado: substrato, transistores, ânodos, camadas orgânicas de cada cor, cátodo comum e encapsulamento. Cada subpixel é uma fonte de luz.',
  defaults: { red: 1, green: 0.6, blue: 0.35 },
  controls: {
    red: { kind: 'number', label: 'Luz do subpixel vermelho', min: 0, max: 1, step: 0.05 },
    green: { kind: 'number', label: 'Luz do subpixel verde', min: 0, max: 1, step: 0.05 },
    blue: { kind: 'number', label: 'Luz do subpixel azul', min: 0, max: 1, step: 0.05 },
  },
  annotations: [
    {
      at: [0, 0, 0],
      anchor: 'oled-substrate',
      text: 'Substrato de plástico flexível (poli-imida)',
    },
    { at: [0, 0, 0], anchor: 'oled-tft', text: 'Transistores de cada subpixel' },
    { at: [0, 0, 0], anchor: 'oled-anode', text: 'Ânodo refletor do subpixel' },
    { at: [0, 0, 0], anchor: 'oled-eml', text: 'Camada emissora: onde a luz nasce' },
    { at: [0, 0, 0], anchor: 'oled-cathode', text: 'Cátodo comum, fino e semitransparente' },
    { at: [0, 0, 0], anchor: 'oled-tfe', text: 'Encapsulamento contra umidade e oxigênio' },
    { at: [0, 0, 0], anchor: 'oled-cover', text: 'Polarizador e vidro de cobertura' },
    {
      at: [0, 0, 0],
      anchor: 'oled-htl',
      text: 'Camadas de transporte de lacunas e de elétrons',
      exploded: true,
    },
  ],
  explode: true,
  describe: (props) => {
    const rgb = read(props);
    const parts = rgb.map((v, i) => `${NAMES[i]} a ${formatNumber(Math.round(v * 100), 3)} %`);
    return `Pixel de OLED ampliado com três subpixels, o azul maior que os outros: ${parts.join(', ')}. Cada subpixel produz a própria luz na camada emissora, entre o ânodo e o cátodo; o subpixel apagado fica preto de verdade.`;
  },
  view: [0.75, 0.8, 1.05],
  ground: 'nenhum',
  stage: { margin: 1.15 },
};

export default function OledPixel(props: OledPixelProps) {
  const rgb = read(props as PartProps);

  return (
    <group>
      <Explode offset={[0, -30, 0]}>
        <Slab size={[W, DEPTH]} y0={0} y1={6} color="#c98a2b" opacity={0.85} roughness={0.35} />
        <Anchor name="oled-substrate" position={[W / 2, 3, 20]} />
      </Explode>
      <Explode offset={[0, -18, 0]}>
        <Slab size={[W, DEPTH]} y0={6} y1={10} color="#5b6067" roughness={0.5} />
        {SUBS.map((s) => (
          <group key={s.x}>
            <Slab
              size={[5, 5]}
              y0={10}
              y1={11.2}
              x={s.x - s.w / 2 + 3}
              z={-DEPTH / 2 + 5}
              color="#24252a"
            />
            <Slab
              size={[5, 5]}
              y0={10}
              y1={11.2}
              x={s.x - s.w / 2 + 3}
              z={-DEPTH / 2 + 12}
              color="#24252a"
            />
          </group>
        ))}
        <Anchor name="oled-tft" position={[SUBS[0].x - SUBS[0].w / 2 + 3, 11.2, -DEPTH / 2 + 5]} />
      </Explode>

      {/* Pixel-defining layer with the wells, and the anodes at their bottom. */}
      <Slab size={[W, DEPTH]} y0={10} y1={11} color="#7d6a55" roughness={0.6} />
      {SUBS.map((s, i) => (
        <group key={s.x}>
          <Slab
            size={[s.w, WELL]}
            y0={11}
            y1={11.6}
            x={s.x}
            color="#d9dde2"
            metalness={0.9}
            roughness={0.2}
          />
          {i === 0 && <Anchor name="oled-anode" position={[s.x - s.w / 2, 11.3, WELL / 2]} />}
        </group>
      ))}
      {/* Banks between the wells. */}
      {[-W / 2 + 2, -21, 2, 39, W / 2 - 2].map((x, k) => (
        <Slab
          key={k}
          size={[k === 0 || k === 4 ? 4 : 5, DEPTH]}
          y0={11}
          y1={16}
          x={x}
          color="#9b8a74"
          roughness={0.6}
        />
      ))}
      <Slab
        size={[W, (DEPTH - WELL) / 2]}
        y0={11}
        y1={16}
        z={-(DEPTH + WELL) / 4}
        color="#9b8a74"
        roughness={0.6}
      />
      <Slab
        size={[W, (DEPTH - WELL) / 2]}
        y0={11}
        y1={16}
        z={(DEPTH + WELL) / 4}
        color="#9b8a74"
        roughness={0.6}
      />

      {/* Organic stack of each subpixel. */}
      <Explode offset={[0, 6, 0]}>
        {SUBS.map((s) => (
          <Slab
            key={s.x}
            size={[s.w, WELL]}
            y0={11.6}
            y1={12.8}
            x={s.x}
            color="#c7cbd2"
            roughness={0.5}
          />
        ))}
        <Anchor name="oled-htl" position={[SUBS[2].x + SUBS[2].w / 2, 12.2, WELL / 2]} />
      </Explode>
      <Explode offset={[0, 13, 0]}>
        {SUBS.map((s, i) => (
          <Slab
            key={s.x}
            size={[s.w, WELL]}
            y0={12.8}
            y1={14.2}
            x={s.x}
            color={s.color}
            roughness={0.4}
            glow={[s.color, 0.03 * rgb[i]!]}
          />
        ))}
        <Anchor name="oled-eml" position={[SUBS[1].x, 14.2, WELL / 2]} />
      </Explode>
      <Explode offset={[0, 20, 0]}>
        {SUBS.map((s) => (
          <Slab
            key={s.x}
            size={[s.w, WELL]}
            y0={14.2}
            y1={15.4}
            x={s.x}
            color="#b9c2cc"
            roughness={0.5}
          />
        ))}
      </Explode>
      <Explode offset={[0, 27, 0]}>
        <Slab
          size={[W, DEPTH]}
          y0={16}
          y1={16.6}
          color="#c9ccd2"
          opacity={0.45}
          metalness={0.8}
          roughness={0.25}
        />
        <Anchor name="oled-cathode" position={[-W / 2, 16.3, 25]} />
      </Explode>
      <Explode offset={[0, 36, 0]}>
        <Slab size={[W, DEPTH]} y0={17} y1={21} color="#dfe9ee" opacity={0.14} roughness={0.05} />
        <Anchor name="oled-tfe" position={[W / 2, 19, -20]} />
      </Explode>
      <Explode offset={[0, 48, 0]}>
        <Slab size={[W, DEPTH]} y0={22} y1={23} color="#3a3d44" opacity={0.45} />
        <Slab size={[W, DEPTH]} y0={23} y1={28} color="#e6eef2" opacity={0.1} roughness={0.03} />
        {SUBS.map((s, i) => (
          <LightColumn
            key={s.x}
            x={s.x}
            y={28}
            size={[s.w, WELL]}
            height={24}
            color={s.color}
            amount={rgb[i]!}
          />
        ))}
        <Anchor name="oled-cover" position={[-W / 2, 25, -20]} />
      </Explode>
    </group>
  );
}
