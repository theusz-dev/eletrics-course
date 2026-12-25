/**
 * A current smartphone opened in layers, generic and without any brand:
 * 147 × 71,5 × 7,8 mm (a common 6,1-inch size), lying screen up.
 *
 * From the bench up: back glass with the camera bump; the internals (a
 * stacked logic board under tin shields at the top, the lithium pouch
 * battery with its protection board and connector, the lower board with
 * the USB-C receptacle, the loudspeaker box and the vibration motor, joined
 * by an amber polyimide flex); the aluminium midframe with its plate; the
 * OLED display under the cover glass, with its flex folding under.
 * Dimensions are typical of teardowns of phones of this size.
 *
 * `battery: 'estufada'` swells the pouch (gas from a damaged cell) and lifts
 * the display off the frame; `corrosion` paints the green and white crust
 * of a phone that got wet around the connectors.
 */
import { useEffect, useMemo } from 'react';
import { ExtrudeGeometry, Path, Shape, type BufferGeometry } from 'three';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import { FONT_SANS, fitText, useCanvasTexture } from '../materials/textures';
import type { PartAnnotation, PartMeta, PartProps, Vec3 } from '../types';

type Battery = 'boa' | 'estufada';

export interface SmartphoneProps {
  battery?: Battery;
  corrosion?: boolean;
  /** Display lit (a plain home screen with no brand). */
  screenOn?: boolean;
}

const L = 147;
const W = 71.5;
const H = 7.8;
const R = 9.5;
const BACK = 0.8;
const PLATE = [5.6, 6.1] as const;
const DISPLAY = [6.3, H] as const;

/** Rounded rectangle in the XZ plane (shape y = −z after the rotation). */
function rounded(w: number, d: number, r: number, cx = 0, cz = 0): Shape {
  const s = new Shape();
  roundedPath(s, w, d, r, cx, cz);
  return s;
}

function roundedPath(p: Path, w: number, d: number, r: number, cx: number, cz: number) {
  const x = w / 2;
  const y = d / 2;
  const rr = Math.min(r, x, y);
  const ox = cx;
  const oy = -cz;
  p.moveTo(ox - x + rr, oy - y);
  p.lineTo(ox + x - rr, oy - y);
  p.quadraticCurveTo(ox + x, oy - y, ox + x, oy - y + rr);
  p.lineTo(ox + x, oy + y - rr);
  p.quadraticCurveTo(ox + x, oy + y, ox + x - rr, oy + y);
  p.lineTo(ox - x + rr, oy + y);
  p.quadraticCurveTo(ox - x, oy + y, ox - x, oy + y - rr);
  p.lineTo(ox - x, oy - y + rr);
  p.quadraticCurveTo(ox - x, oy - y, ox - x + rr, oy - y);
}

/** Extrudes a shape drawn in XZ from y0 up to y1. */
function slab(shape: Shape, y0: number, y1: number, bevel = 0): BufferGeometry {
  const g = new ExtrudeGeometry(shape, {
    depth: Math.max(y1 - y0 - 2 * bevel, 0.01),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 10,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0 + bevel, 0);
  return g;
}

/** The frame: a rounded band with the inside open. */
function band(): Shape {
  const s = rounded(W, L, R);
  const hole = new Path();
  roundedPath(hole, W - 2.6, L - 2.6, R - 1.3, 0, 0);
  s.holes.push(hole);
  return s;
}

// Layout of the internals (mm, phone centre at the origin, +z towards the USB-C end).
const BOARD = { x: 4, z: -44, w: 58, d: 50 };
const CAMERA = { x: -22, z: -56, s: 22 };
const BAT = { x: -2, z: 22, w: 62, d: 72 };
const LOWER = { z: 64, w: 54, d: 13 };
const SHIELDS: [number, number, number, number][] = [
  // x, z, w, d over the logic board
  [8, -50, 34, 22],
  [16, -27, 22, 12],
  [-12, -26, 20, 12],
];

/** Exploded view: laid out side by side, as in a teardown photo. */
const LIFT = {
  internals: [0, 1, 0] as Vec3,
  battery: [84, 0, 0] as Vec3,
  board: [0, 3, 0] as Vec3,
  frame: [-80, 0, 0] as Vec3,
  display: [-158, -DISPLAY[0] + BACK, 0] as Vec3,
};

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    battery: (p.battery === 'estufada' ? 'estufada' : 'boa') as Battery,
    corrosion: Boolean(p.corrosion),
    screenOn: Boolean(p.screenOn),
  };
};

export const meta: PartMeta = {
  id: 'smartphone',
  label: 'Celular por dentro',
  category: 'energia',
  summary:
    'Celular atual de 6,1 polegadas aberto em camadas: vidro traseiro e câmeras, placa lógica com blindagens, bateria de lítio com placa de proteção, placa inferior com o USB-C, alto-falante, motor de vibração, chassi de alumínio e tela OLED com o cabo flat.',
  defaults: { battery: 'boa', corrosion: false, screenOn: true },
  controls: {
    battery: {
      kind: 'select',
      label: 'Bateria',
      options: [
        { value: 'boa', label: 'Boa' },
        { value: 'estufada', label: 'Estufada' },
      ],
    },
    corrosion: { kind: 'toggle', label: 'Corrosão de água' },
    screenOn: { kind: 'toggle', label: 'Tela acesa' },
  },
  annotations: (props) => {
    const p = resolve(props);
    const list: PartAnnotation[] = [
      {
        at: [0, 0, 0],
        anchor: 'ph-display',
        text: 'Tela OLED colada sob o vidro frontal',
        exploded: true,
      },
      {
        at: [0, 0, 0],
        anchor: 'ph-display-flex',
        text: 'Cabo flat da tela: dobra por baixo e encaixa na placa',
        exploded: true,
      },
      {
        at: [0, 0, 0],
        anchor: 'ph-frame',
        text: 'Chassi de alumínio: estrutura e antenas',
        exploded: true,
      },
      {
        at: [0, 0, 0],
        anchor: 'ph-board',
        text: 'Placa lógica: processador, memória e PMIC sob as blindagens',
      },
      { at: [0, 0, 0], anchor: 'ph-btb', text: 'Conectores placa a placa', exploded: true },
      {
        at: [0, 0, 0],
        anchor: 'ph-battery',
        text:
          p.battery === 'estufada'
            ? 'Bateria estufada: gás de célula danificada. Não fure, não dobre, não aqueça'
            : 'Bateria de íon-lítio em bolsa, 3,87 V',
      },
      {
        at: [0, 0, 0],
        anchor: 'ph-bms',
        text: 'Placa de proteção da bateria e o conector',
        exploded: true,
      },
      { at: [0, 0, 0], anchor: 'ph-usb', text: 'Conector USB-C na placa inferior' },
      {
        at: [0, 0, 0],
        anchor: 'ph-flex',
        text: 'Flex que liga a placa inferior à placa lógica',
        exploded: true,
      },
      { at: [0, 0, 0], anchor: 'ph-motor', text: 'Motor de vibração', exploded: true },
      { at: [0, 0, 0], anchor: 'ph-camera', text: 'Câmeras traseiras', exploded: true },
    ];
    if (p.corrosion)
      list.push({
        at: [0, 0, 0],
        anchor: 'ph-corrosion',
        text: 'Corrosão: crosta verde e branca entre os pinos',
        exploded: true,
      });
    return list;
  },
  explode: true,
  cutaway: true,
  cut: { normal: [-1, 0, 0], through: [6, 0, 0] },
  describe: (props) => {
    const p = resolve(props);
    return [
      'Celular de 147 × 71,5 × 7,8 mm, deitado com a tela para cima.',
      'Por baixo, o vidro traseiro com o bloco de câmeras. Dentro, a placa lógica no alto, com o processador, a memória e o PMIC debaixo de blindagens de metal; a bateria em bolsa ocupando o meio; e embaixo a placa inferior com o conector USB-C, o alto-falante e o motor de vibração, ligada à placa lógica por um cabo flat cor de âmbar.',
      'Por cima, o chassi de alumínio e a tela OLED colada ao vidro frontal, com o cabo flat dela dobrado por baixo.',
      p.battery === 'estufada'
        ? 'A bateria está estufada e empurra a tela para fora do chassi.'
        : '',
      p.corrosion ? 'Há corrosão verde e branca em volta dos conectores.' : '',
    ]
      .filter(Boolean)
      .join(' ');
  },
  view: [0.75, 1.1, 0.9],
};

function useBatteryLabel() {
  return useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#1d1f22';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#e8eaec';
      fitText(ctx, 'Bateria de íon-lítio', w * 0.08, h * 0.18, w * 0.84, h * 0.1, {
        weight: 700,
        align: 'left',
      });
      const lines = [
        'Tensão nominal: 3,87 V',
        'Tensão de carga: 4,45 V',
        'Capacidade: 3.300 mAh  12,8 Wh',
        'Não fure, não dobre, não aqueça',
      ];
      lines.forEach((t, i) =>
        fitText(ctx, t, w * 0.08, h * (0.36 + i * 0.12), w * 0.84, h * 0.065, { align: 'left' }),
      );
    },
    'phone-battery-label',
    { width: 512, height: 600, fonts: [`700 40px ${FONT_SANS}`] },
  );
}

function useHomeScreen(on: boolean) {
  return useCanvasTexture(
    (ctx, w, h) => {
      if (!on) {
        ctx.fillStyle = '#050607';
        ctx.fillRect(0, 0, w, h);
        return;
      }
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#1f3b6b');
      g.addColorStop(1, '#5a2a6b');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      fitText(ctx, '9:41', w * 0.5, h * 0.12, w * 0.5, h * 0.06, { weight: 300 });
      const cols = 4;
      for (let r = 0; r < 5; r++)
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = `hsl(${(r * cols + c) * 37}, 55%, 58%)`;
          const s = w * 0.15;
          const x = w * 0.1 + c * w * 0.21;
          const y = h * 0.24 + r * h * 0.12;
          ctx.beginPath();
          ctx.roundRect(x, y, s, s, s * 0.25);
          ctx.fill();
        }
    },
    `phone-screen|${on}`,
    { width: 360, height: 740 },
  );
}

export default function Smartphone(props: SmartphoneProps) {
  const p = resolve(props as PartProps);
  const swell = p.battery === 'estufada' ? 2.6 : 0;

  const geo = useMemo(() => {
    const frameBand = slab(band(), BACK, H - 0.4, 0.3);
    const plateShape = rounded(W - 2, L - 2, R - 1);
    const hole = new Path();
    roundedPath(hole, CAMERA.s + 2, CAMERA.s + 2, 4, CAMERA.x, CAMERA.z);
    plateShape.holes.push(hole);
    return {
      back: slab(rounded(W, L, R), 0, BACK, 0.25),
      bump: slab(rounded(CAMERA.s + 4, CAMERA.s + 4, 6, CAMERA.x, CAMERA.z), -1.4, 0.05, 0.4),
      frame: frameBand,
      plate: slab(plateShape, PLATE[0], PLATE[1]),
      panel: slab(rounded(W - 1.2, L - 1.2, R - 0.6), DISPLAY[0], DISPLAY[1] - 0.6),
      glass: slab(rounded(W - 0.4, L - 0.4, R - 0.2), DISPLAY[1] - 0.6, DISPLAY[1], 0.25),
      board: slab(rounded(BOARD.w, BOARD.d, 3, BOARD.x, BOARD.z), BACK + 0.6, BACK + 1.6),
      lower: slab(rounded(LOWER.w, LOWER.d, 2, 0, LOWER.z), BACK + 0.6, BACK + 1.4),
    };
  }, []);
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo]);

  const label = useBatteryLabel();
  const screen = useHomeScreen(p.screenOn);
  const batTop = BACK + 0.6 + 4.2 + swell;

  return (
    <group position={[0, 1.4, 0]}>
      {/* Back glass and camera bump. */}
      <mesh geometry={geo.back}>
        <Material
          preset="glass"
          color="#2c3238"
          roughness={0.18}
          transmission={0}
          clip
          cutColor="#1c2024"
        />
      </mesh>
      <mesh geometry={geo.bump}>
        <Material preset="glass" color="#2c3238" roughness={0.18} transmission={0} />
      </mesh>
      {[
        [-5, -5],
        [5, 5],
      ].map(([dx, dz]) => (
        <group key={`${dx}`} position={[CAMERA.x + dx!, -1.45, CAMERA.z + dz!]}>
          <mesh rotation={[Math.PI, 0, 0]}>
            <cylinderGeometry args={[4.2, 4.2, 0.2, 40]} />
            <Material preset="brushedAluminum" color="#9aa2a8" />
          </mesh>
          <mesh position={[0, -0.05, 0]}>
            <cylinderGeometry args={[3.2, 3.2, 0.15, 40]} />
            <Material preset="glass" color="#0b0d12" roughness={0.05} transmission={0} />
          </mesh>
        </group>
      ))}

      <Explode offset={LIFT.internals}>
        {/* Camera module (sits in the plate's opening). */}
        <group>
          <mesh position={[CAMERA.x, BACK + 2.6, CAMERA.z]}>
            <boxGeometry args={[CAMERA.s - 1, 4, CAMERA.s - 1]} />
            <Material preset="absBlack" color="#202326" />
          </mesh>
          <Anchor name="ph-camera" position={[CAMERA.x, BACK + 5, CAMERA.z]} />
        </group>
        {/* Lower board: USB-C receptacle, microphone, loudspeaker and vibration motor. */}
        <mesh geometry={geo.lower}>
          <Material preset="solderMaskBlue" color="#1d2a36" />
        </mesh>
        <mesh position={[0, BACK + 2.8, L / 2 - 4]}>
          <boxGeometry args={[8.94, 3.26, 7.35]} />
          <Material preset="steel" color="#c7ccd0" metalness={0.9} roughness={0.3} />
        </mesh>
        <mesh position={[0, BACK + 2.8, L / 2 - 0.3]}>
          <boxGeometry args={[6.6, 0.7, 0.2]} />
          <Material preset="absBlack" color="#111" />
        </mesh>
        <Anchor name="ph-usb" position={[0, BACK + 4.4, L / 2 - 4]} />
        <mesh position={[18, BACK + 2.9, LOWER.z + 0.5]}>
          <boxGeometry args={[16, 4.2, 10]} />
          <Material preset="absBlack" color="#26292c" />
        </mesh>
        <mesh position={[-19, BACK + 2.6, LOWER.z - 1]}>
          <boxGeometry args={[14, 3.6, 8]} />
          <Material preset="steel" color="#8d949a" />
        </mesh>
        <Anchor name="ph-motor" position={[-19, BACK + 4.4, LOWER.z - 1]} />
        {/* Flex from the lower board up the side to the logic board. */}
        <mesh position={[W / 2 - 5, BACK + 1.0, 4]}>
          <boxGeometry args={[4, 0.12, 110]} />
          <Material color="#c9882c" roughness={0.45} metalness={0} />
        </mesh>
        <Anchor name="ph-flex" position={[W / 2 - 5, BACK + 1.4, 16]} />
      </Explode>

      <Explode offset={LIFT.battery}>
        <mesh position={[BAT.x, BACK + 0.6 + (4.2 + swell) / 2, BAT.z]} scale={[1, 1, 1]}>
          <boxGeometry args={[BAT.w, 4.2 + swell, BAT.d]} />
          <Material color="#2a2d31" roughness={0.55} metalness={0.15} clip cutColor="#6b6e72" />
        </mesh>
        {swell > 0 && (
          <mesh position={[BAT.x, batTop - 0.2, BAT.z]} scale={[BAT.w / 2 - 2, 1.4, BAT.d / 2 - 2]}>
            <sphereGeometry args={[1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <Material color="#2a2d31" roughness={0.5} metalness={0.15} clip />
          </mesh>
        )}
        <mesh
          position={[BAT.x, batTop + 0.01 + (swell > 0 ? 1.2 : 0), BAT.z + 4]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[40, 46]} />
          <Material map={label} roughness={0.6} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
        <Anchor name="ph-battery" position={[BAT.x - 14, batTop + 1, BAT.z + 18]} />
        {/* Protection board and flex at the top edge of the pouch. */}
        <mesh position={[BAT.x, BACK + 2.6, BAT.z - BAT.d / 2 - 2.5]}>
          <boxGeometry args={[34, 1.4, 4.5]} />
          <Material preset="solderMaskBlue" color="#1f3326" />
        </mesh>
        <mesh position={[BAT.x + 12, BACK + 3.4, BAT.z - BAT.d / 2 - 7]}>
          <boxGeometry args={[6, 0.12, 9]} />
          <Material color="#c9882c" roughness={0.45} metalness={0} />
        </mesh>
        <Anchor name="ph-bms" position={[BAT.x - 6, BACK + 3.6, BAT.z - BAT.d / 2 - 2.5]} />
      </Explode>

      <Explode offset={LIFT.board}>
        <mesh geometry={geo.board}>
          <Material preset="solderMaskBlue" color="#14313a" clip cutColor="#c49a3a" />
        </mesh>
        {SHIELDS.map(([x, z, w, d]) => (
          <mesh key={`${x}-${z}`} position={[x, BACK + 1.6 + 0.6, z]}>
            <boxGeometry args={[w, 1.2, d]} />
            <Material preset="tin" color="#c2c6c9" roughness={0.35} clip />
          </mesh>
        ))}
        {/* Board-to-board connectors (battery, display, lower flex). */}
        {(
          [
            [BAT.x + 12, -22, 6, 3],
            [-14, -36, 8, 3],
            [W / 2 - 5, -24, 3.5, 7],
          ] as [number, number, number, number][]
        ).map(([x, z, w, d]) => (
          <group key={`${x}-${z}`} position={[x, BACK + 1.6, z]}>
            <mesh position={[0, 0.4, 0]}>
              <boxGeometry args={[w, 0.8, d]} />
              <Material preset="absBlack" color="#1a1a1a" />
            </mesh>
            <mesh position={[0, 0.82, 0]}>
              <boxGeometry args={[w * 0.9, 0.04, d * 0.4]} />
              <Material preset="gold" />
            </mesh>
          </group>
        ))}
        <Anchor name="ph-btb" position={[-14, BACK + 2.8, -36]} />
        {/* A few parts outside the shields. */}
        {Array.from({ length: 14 }, (_, i) => {
          const x = -20 + (i % 7) * 3.6;
          const z = -64 + Math.floor(i / 7) * 2.4;
          return (
            <mesh key={i} position={[x + 30, BACK + 1.85, z]}>
              <boxGeometry args={[1, 0.5, 0.5]} />
              <Material preset="ceramicTan" />
            </mesh>
          );
        })}
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[-18 + i * 3.4, BACK + 2.1, -46]}>
            <boxGeometry args={[2.5, 1, 2]} />
            <Material preset="ferrite" color="#3e4246" />
          </mesh>
        ))}
        <Anchor name="ph-board" position={[8, BACK + 3.4, -50]} />
        {p.corrosion && (
          <group>
            {(
              [
                [BAT.x + 12, -22, 5],
                [W / 2 - 5, -24, 4],
                [-16, -34, 3],
              ] as Vec3[]
            ).map(([x, z, r]) => (
              <mesh
                key={`${x}-${z}`}
                position={[x, BACK + 1.62, z]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <circleGeometry args={[r, 24]} />
                <Material color="#5fa37a" roughness={0.95} transparent opacity={0.85} />
              </mesh>
            ))}
            <Anchor name="ph-corrosion" position={[BAT.x + 12, BACK + 2, -22]} />
          </group>
        )}
      </Explode>

      <Explode offset={LIFT.frame}>
        <mesh geometry={geo.frame}>
          <Material preset="brushedAluminum" color="#b8bcc0" clip cutColor="#8a8e92" />
        </mesh>
        <mesh geometry={geo.plate}>
          <Material preset="aluminum" color="#9ca1a6" clip />
        </mesh>
        {/* Antenna breaks in the frame. */}
        {[-L / 2 + 22, L / 2 - 22].map((z) => (
          <mesh key={z} position={[-W / 2 + 0.6, H / 2, z]}>
            <boxGeometry args={[1.4, H - 2.2, 1.2]} />
            <Material preset="absDark" color="#3a3d40" />
          </mesh>
        ))}
        <Anchor name="ph-frame" position={[-W / 2, H, -10]} />
      </Explode>

      <Explode offset={LIFT.display}>
        <group position={[0, swell, 0]}>
          <mesh geometry={geo.panel}>
            <Material color="#0d0f11" roughness={0.6} clip />
          </mesh>
          <mesh geometry={geo.glass}>
            <Material preset="glass" color="#0a0b0d" roughness={0.04} transmission={0} clip />
          </mesh>
          <mesh position={[0, DISPLAY[1] + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[W - 4, L - 4]} />
            <Material
              map={screen}
              emissiveMap={screen}
              emissive={p.screenOn ? '#ffffff' : '#000000'}
              emissiveIntensity={p.screenOn ? 0.9 : 0}
              roughness={0.05}
              clip
              polygonOffset
              polygonOffsetFactor={-2}
            />
          </mesh>
          <mesh position={[-14, DISPLAY[0] - 0.1, -36]}>
            <boxGeometry args={[8, 0.12, 20]} />
            <Material color="#c9882c" roughness={0.45} metalness={0} />
          </mesh>
          <Anchor name="ph-display" position={[16, DISPLAY[1], 30]} />
          <Anchor name="ph-display-flex" position={[-14, DISPLAY[0] - 0.2, -30]} />
        </group>
      </Explode>
    </group>
  );
}
