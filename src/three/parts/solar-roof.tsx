/**
 * A 60-cell module on a ceramic tile roof, with its rails, the conduit down
 * the wall and the inverter showing the power (lesson 10.4). The light of the
 * scene follows the irradiance; a leaf shades one cell. Sizes: roof tiles
 * about 400 × 220 mm with the usual 30 % slope, module and frame from the
 * kit's `solar-panel`, wall inverter of 365 × 370 mm.
 */
import { BufferAttribute, BufferGeometry } from 'three';
import { formatNumber } from '../core/format';
import { Material } from '../materials/Material';
import { getNoiseTexture } from '../materials/textures';
import { Wire, useDisposable } from '../shapes/Wire';
import type { PartMeta, PartProps } from '../types';
import { merge } from './_power-shared';
import { AmbientLevel, Display, RoundedBox } from './_lesson-scene-kit';
import SolarPanel from './solar-panel';

export interface SolarRoofProps {
  /** Sunlight on the panel (W/m²). */
  irradiance?: number;
  /** Fraction of one cell covered by a leaf. */
  shade?: number;
  /** Power delivered (W), shown on the inverter. */
  power?: number;
}

const ROOF_W = 2300;
const ROWS = 4;
const ROW = 340;
const WAVE = 192;
const AMP = 34;
const ROOF_D = ROWS * ROW;
const SLOPE = Math.atan(0.3);
/** Height of the eaves. */
const EAVES = 760;
const WALL_Z = 520;

const read = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    irradiance: Math.max(0, Math.min(1000, Number(p.irradiance) || 0)),
    shade: Math.max(0, Math.min(1, Number(p.shade) || 0)),
    power: Math.max(0, Number(p.power) || 0),
  };
};

export const meta: PartMeta = {
  id: 'solar-roof',
  label: 'Painel solar no telhado',
  category: 'energia',
  summary:
    'Módulo de 60 células sobre um telhado de cerâmica, com os trilhos de alumínio, o eletroduto e o inversor na parede.',
  defaults: { irradiance: 1000, shade: 0, power: 330 },
  controls: {
    irradiance: { kind: 'number', label: 'Sol', min: 100, max: 1000, step: 50, unit: 'W/m²' },
    shade: { kind: 'number', label: 'Sombra numa célula', min: 0, max: 1, step: 0.05 },
    power: { kind: 'number', label: 'Potência', min: 0, max: 360, step: 1, unit: 'W' },
  },
  annotations: [
    { at: [-300, 1080, 120], text: 'Módulo de 60 células, inclinado como o telhado' },
    { at: [560, 480, WALL_Z + 160], text: 'Inversor: procura o ponto de máxima potência' },
  ],
  describe: (props) => {
    const p = read(props);
    return `Painel solar num telhado de cerâmica com sol de ${formatNumber(p.irradiance)} W/m²${p.shade > 0 ? ` e uma folha cobrindo ${formatNumber(Math.round(p.shade * 100))} % de uma célula` : ''}. O inversor mostra ${formatNumber(Math.round(p.power))} W.`;
  },
  view: [0.34, 0.5, 1],
  stage: { margin: 1.08 },
  ground: 'nenhum',
};

/** Barrel tiles: waves across the roof, one step down at the end of every row. */
function tilesGeometry(): BufferGeometry {
  const nx = Math.round(ROOF_W / 9);
  const parts: BufferGeometry[] = [];
  const wave = (x: number) => {
    const s = Math.sin((x / WAVE) * Math.PI * 2);
    return AMP * Math.sign(s) * Math.abs(s) ** 0.75;
  };
  const strip = (at: (x: number, v: number) => [number, number], nv: number, v0: number) => {
    const pos: number[] = [];
    const uv: number[] = [];
    const index: number[] = [];
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nx; i++) {
        const x = (i / nx - 0.5) * ROOF_W;
        const [y, z] = at(x, j / nv);
        pos.push(x, y, z);
        uv.push(x / 420, (v0 + z) / 420);
        if (i < nx && j < nv) {
          const a = j * (nx + 1) + i;
          index.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2);
        }
      }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  };
  for (let r = 0; r < ROWS; r++) {
    const z0 = -ROOF_D / 2 + r * ROW;
    // Each row climbs a little towards its lower edge, over the next one.
    parts.push(strip((x, v) => [wave(x) + v * 26, z0 + v * (ROW + 18)], 2, r * 71));
    parts.push(strip((x, v) => [wave(x) + 26 - v * 26, z0 + ROW + 18], 1, r * 71));
  }
  return merge(parts);
}

export default function SolarRoof(props: SolarRoofProps) {
  const p = read(props as PartProps);
  const tiles = useDisposable(() => tilesGeometry(), []);
  const roofY = EAVES + (ROOF_D / 2) * Math.sin(SLOPE) + 40;

  return (
    <group>
      <AmbientLevel level={0.3 + 0.75 * (p.irradiance / 1000)} />

      {/* Wall below the eaves. */}
      <RoundedBox
        size={[ROOF_W - 260, EAVES + 40, 120]}
        radius={4}
        position={[0, (EAVES + 40) / 2, WALL_Z - 60]}
      >
        <Material color="#e9e0cf" roughness={0.92} roughnessMap={getNoiseTexture()} />
      </RoundedBox>
      <RoundedBox size={[ROOF_W - 252, 90, 10]} radius={3} position={[0, 45, WALL_Z]}>
        <Material color="#8d8577" roughness={0.9} />
      </RoundedBox>

      <group position={[0, roofY, 40]} rotation={[SLOPE, 0, 0]}>
        {/* Boards under the tiles and the fascia. */}
        <RoundedBox size={[ROOF_W - 40, 30, ROOF_D - 40]} radius={4} position={[0, -56, 0]}>
          <Material color="#7a5535" roughness={0.75} />
        </RoundedBox>
        <mesh geometry={tiles} castShadow receiveShadow>
          <Material color="#b9603a" roughness={0.82} roughnessMap={getNoiseTexture()} />
        </mesh>
        {/* Rails and the module. */}
        {[-300, 300].map((z) => (
          <RoundedBox key={z} size={[1880, 40, 40]} radius={3} position={[0, 82, z]}>
            <Material preset="aluminum" />
          </RoundedBox>
        ))}
        {[-850, -430, 430, 850].flatMap((x) =>
          [-300, 300].map((z) => (
            <RoundedBox key={`${x}${z}`} size={[36, 60, 60]} radius={3} position={[x, 38, z + 20]}>
              <Material preset="steel" />
            </RoundedBox>
          )),
        )}
        <group position={[0, 103, 0]}>
          <SolarPanel cells={60} shade={p.shade} />
        </group>
      </group>

      {/* Conduit from the roof to the inverter. */}
      <Wire
        points={[
          [560, EAVES + 30, WALL_Z + 24],
          [560, 560, WALL_Z + 24],
        ]}
        radius={14}
        radial={24}
        material={{ preset: 'pvc', color: '#55595f' }}
      />
      <group position={[560, 380, WALL_Z]}>
        <RoundedBox size={[380, 400, 140]} radius={26} position={[0, 0, 74]}>
          <Material color="#f2f3f4" roughness={0.42} clearcoat={0.3} />
        </RoundedBox>
        <RoundedBox size={[300, 130, 8]} radius={3} position={[0, 70, 145]}>
          <Material color="#24272c" roughness={0.3} />
        </RoundedBox>
        <Display
          text={`${formatNumber(Math.round(p.power))} W`}
          width={270}
          height={104}
          position={[0, 70, 150]}
          color="#6df08a"
        />
        {[0, 1, 2, 3, 4].map((k) => (
          <RoundedBox key={k} size={[210, 7, 6]} radius={2} position={[0, -60 - k * 20, 144]}>
            <Material color="#b9bec4" roughness={0.5} />
          </RoundedBox>
        ))}
      </group>
    </group>
  );
}
