/**
 * Lesson 17.3: a kitchen counter lit by an LED strip under the cabinet. The
 * strip is drawn LED by LED: the brightness falls along it as the voltage
 * drops, the dimmer dims all of it, and a long strip runs back in more rows.
 * The supply sits on top of the cabinet.
 */
import { useLayoutEffect, useMemo, useRef } from 'react';
import { Color, Object3D, type InstancedMesh } from 'three';
import { formatNumber } from '../core/format';
import { useQuality } from '../core/quality';
import { Material } from '../materials/Material';
import { FONT_SANS, fitText, useCanvasTexture } from '../materials/textures';
import { Wire } from '../shapes/Wire';
import type { PartMeta, PartProps } from '../types';
import { roundedRectShape } from './_passive-common';
import { Plant } from './_scene-furniture';
import { Shadowed, Slab, Sun } from './_scene-kit';

export interface LedStripSceneProps {
  /** Relative light at the start, middle and end of the strip (0 to 1). */
  start?: number;
  middle?: number;
  end?: number;
  voltage?: number;
  /** The far end is fed too. */
  bothEnds?: boolean;
}

const W = 2600;
const CABINET_Y = 1430;
const STRIP_W = 2360;
const COUNT = 72;

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  const level = (v: unknown) => Math.min(1, Math.max(0, Number(v) || 0));
  return {
    start: level(p.start),
    middle: level(p.middle),
    end: level(p.end),
    voltage: Number(p.voltage) === 24 ? 24 : 12,
    bothEnds: p.bothEnds === true,
  };
};

export const meta: PartMeta = {
  id: 'scene-led-strip',
  label: 'Bancada de cozinha com fita de LED',
  category: 'cenas',
  summary:
    'Bancada de cozinha iluminada por uma fita de LED sob o armário, com a fonte em cima: o brilho cai ao longo da fita como na conta da aula.',
  defaults: { start: 0.9, middle: 0.7, end: 0.5, voltage: 12, bothEnds: false },
  controls: {
    start: { kind: 'number', label: 'Brilho no começo', min: 0, max: 1, step: 0.05 },
    middle: { kind: 'number', label: 'Brilho no meio', min: 0, max: 1, step: 0.05 },
    end: { kind: 'number', label: 'Brilho no fim', min: 0, max: 1, step: 0.05 },
    voltage: {
      kind: 'select',
      label: 'Tensão',
      options: [
        { value: 12, label: '12 V' },
        { value: 24, label: '24 V' },
      ],
    },
    bothEnds: { kind: 'toggle', label: 'Alimentada pelas duas pontas' },
  },
  annotations: [
    { at: [-W / 2 + 330, CABINET_Y + 800, -120], text: 'Fonte chaveada em cima do armário' },
    { at: [-STRIP_W / 2, CABINET_Y - 10, 60], text: 'Começo da fita: tensão mais alta' },
    { at: [STRIP_W / 2, CABINET_Y - 10, 60], text: 'Fim da fita: a tensão caiu no caminho' },
  ],
  describe: (props) => {
    const p = resolve(props);
    const pct = (v: number) => `${formatNumber(Math.round(v * 100))} %`;
    return `Bancada de cozinha com fita de LED de ${p.voltage} V sob o armário: ${pct(p.start)} do brilho no começo, ${pct(p.middle)} no meio e ${pct(p.end)} no fim.`;
  },
  view: [0.24, 0.1, 1],
  stage: {
    environment: 'interno',
    environmentIntensity: 0.12,
    background: '#15181d',
    surface: false,
    margin: 0.86,
  },
};

function drawSupply(voltage: number) {
  return (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = '#f2f2ee';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#1b1f24';
    fitText(c, `FONTE ${voltage} V`, w / 2, h * 0.36, w * 0.8, h * 0.32, {
      weight: 800,
      family: FONT_SANS,
    });
    fitText(c, 'ENTRADA 100-240 V~  60 Hz', w / 2, h * 0.7, w * 0.86, h * 0.14, {
      weight: 600,
      family: FONT_SANS,
    });
  };
}

export default function LedStripScene(props: LedStripSceneProps) {
  const p = resolve(props as PartProps);
  const low = useQuality((s) => s.level === 'baixa');
  const leds = useRef<InstancedMesh>(null);
  const label = useCanvasTexture(drawSupply(p.voltage), `fonte-${p.voltage}`, {
    width: 512,
    height: 200,
    fonts: [`800 40px ${FONT_SANS}`],
  });
  const levelAt = useMemo(
    () => (t: number) =>
      t < 0.5
        ? p.start + (p.middle - p.start) * t * 2
        : p.middle + (p.end - p.middle) * (t * 2 - 1),
    [p.start, p.middle, p.end],
  );
  useLayoutEffect(() => {
    const m = leds.current;
    if (!m) return;
    const o = new Object3D();
    const c = new Color();
    for (let i = 0; i < COUNT; i++) {
      const t = i / (COUNT - 1);
      o.position.set((t - 0.5) * STRIP_W, 0, 0);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      c.setRGB(1, 0.82, 0.55).multiplyScalar(0.15 + levelAt(t) * 24);
      m.setColorAt(i, c);
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [levelAt]);
  const lights = low ? 4 : 8;
  const board = useMemo(() => roundedRectShape(300, 190, 26), []);
  return (
    <Shadowed>
      <Slab size={[W, 2700, 90]} position={[0, 1350, -345]} finish="reboco" color="#d6d3ca" />
      <Slab size={[W, 540, 12]} position={[0, 1170, -294]} finish="azulejo" />
      {/* Counter with doors below. */}
      <Slab
        size={[W, 40, 620]}
        position={[0, 900, 10]}
        radius={6}
        finish="porcelanato"
        color="#8f8c88"
      />
      <Slab size={[W - 20, 760, 540]} position={[0, 500, -30]} color="#e6e3dc" roughness={0.5} />
      <Slab size={[W - 80, 110, 460]} position={[0, 60, -60]} color="#2b2d30" roughness={0.8} />
      {Array.from({ length: 4 }, (_, i) => {
        const w = (W - 40) / 4;
        const x = -W / 2 + 20 + w * (i + 0.5);
        return (
          <group key={i}>
            <Slab
              size={[w - 8, 740, 22]}
              position={[x, 500, 250]}
              radius={4}
              color="#f1efe9"
              roughness={0.42}
            />
            <Slab
              size={[w - 8, 690, 22]}
              position={[x, CABINET_Y + 370, 12]}
              radius={4}
              finish="madeira"
              color="#d0ac86"
              turn
            />
            <mesh position={[x + (i % 2 ? -1 : 1) * (w / 2 - 50), CABINET_Y + 90, 38]}>
              <capsuleGeometry args={[6, 110, 6, 14]} />
              <Material preset="steel" roughness={0.3} />
            </mesh>
            <mesh position={[x + (i % 2 ? -1 : 1) * (w / 2 - 50), 780, 276]}>
              <capsuleGeometry args={[6, 110, 6, 14]} />
              <Material preset="steel" roughness={0.3} />
            </mesh>
          </group>
        );
      })}
      <Slab
        size={[W - 20, 720, 290]}
        position={[0, CABINET_Y + 370, -150]}
        color="#cfc9bd"
        roughness={0.6}
      />
      {/* The strip in its aluminium channel. */}
      <Slab
        size={[STRIP_W + 60, 12, 20]}
        position={[0, CABINET_Y - 2, -20]}
        color="#c9ccd0"
        metalness={0.8}
        roughness={0.35}
      />
      <instancedMesh
        ref={leds}
        args={[undefined, undefined, COUNT]}
        position={[0, CABINET_Y - 10, -20]}
        frustumCulled={false}
        userData={{ noShadow: true }}
      >
        <boxGeometry args={[11, 5, 9]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      {Array.from({ length: lights }, (_, i) => {
        const t = (i + 0.5) / lights;
        return (
          <pointLight
            key={i}
            position={[(t - 0.5) * STRIP_W, CABINET_Y - 60, -20]}
            color="#ffd9a0"
            intensity={levelAt(t) * (8 / lights) * 5.2e5}
          />
        );
      })}
      {/* Supply on the cabinet and the cable to the strip. */}
      <group position={[-W / 2 + 330, CABINET_Y + 730, -110]}>
        <Slab
          size={[300, 60, 110]}
          position={[0, 30, 0]}
          radius={6}
          color="#d3d6d9"
          metalness={0.7}
          roughness={0.4}
        />
        <mesh position={[0, 30, 55.8]}>
          <planeGeometry args={[270, 50]} />
          <meshPhysicalMaterial map={label} roughness={0.6} />
        </mesh>
      </group>
      <Wire
        points={[
          [-W / 2 + 180, CABINET_Y + 755, -90],
          [-W / 2 + 60, CABINET_Y + 748, -40],
          [-W / 2 - 14, CABINET_Y + 690, -30],
          [-W / 2 - 14, CABINET_Y + 30, -30],
          [-STRIP_W / 2 - 30, CABINET_Y - 12, -20],
        ]}
        radius={5}
        smooth
        material={{ preset: 'pvc', color: '#e8e6e1' }}
      />
      {p.bothEnds && (
        <Wire
          points={[
            [-W / 2 + 480, CABINET_Y + 760, -90],
            [0, CABINET_Y + 742, -40],
            [W / 2 - 40, CABINET_Y + 748, -30],
            [W / 2 + 14, CABINET_Y + 680, -30],
            [W / 2 + 14, CABINET_Y + 30, -30],
            [STRIP_W / 2 + 30, CABINET_Y - 12, -20],
          ]}
          radius={5}
          smooth
          material={{ preset: 'pvc', color: '#e8e6e1' }}
        />
      )}
      {/* On the counter. */}
      <mesh position={[-760, 926, 60]} rotation={[-Math.PI / 2, 0, 0.3]}>
        <extrudeGeometry args={[board, { depth: 18, bevelEnabled: false }]} />
        <Material color="#a9794f" roughness={0.7} />
      </mesh>
      {[
        [-800, 48, '#c22a1e'],
        [-715, 42, '#d9571f'],
        [-690, 44, '#c22a1e'],
      ].map(([x, r, c], i) => (
        <mesh key={i} position={[Number(x), 942 + Number(r), 40 + i * 46]} scale={[1, 0.86, 1]}>
          <sphereGeometry args={[Number(r), 32, 20]} />
          <Material color={String(c)} roughness={0.3} clearcoat={0.5} />
        </mesh>
      ))}
      <mesh position={[60, 1010, -60]}>
        <cylinderGeometry args={[78, 62, 170, 40]} />
        <Material preset="steel" roughness={0.25} />
      </mesh>
      <mesh position={[60, 1100, -60]}>
        <cylinderGeometry args={[80, 80, 10, 40]} />
        <Material preset="absBlack" />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[430 + i * 120, 974, -30]}>
          <cylinderGeometry args={[42, 34, 100, 32]} />
          <Material color={['#e9e4d8', '#7ea3a3', '#e9e4d8'][i]} roughness={0.35} />
        </mesh>
      ))}
      <Plant position={[1030, 920, -40]} h={420} />
      <Sun
        from={[1800, 4200, 3800]}
        target={[0, 1100, 0]}
        radius={2200}
        intensity={0.45}
        color="#b9ccf0"
      />
    </Shadowed>
  );
}
