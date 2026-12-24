/* eslint-disable react-hooks/immutability -- React Three Fiber mutates three.js objects; this React Compiler rule does not apply here (the compiler is not used). */
/**
 * A house with solar panels on its front slope, in real size, under the sun of
 * a given latitude, month and hour: the light comes from where the sun is, so
 * the shadows of the water tank fall where they would (the lesson computes them
 * from the same layout, `_solar-house-layout`). A compass rose on the ground
 * shows which way the roof looks.
 */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  BufferGeometry,
  CatmullRomCurve3,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Line,
  LineBasicMaterial,
  Mesh,
  PCFShadowMap,
  Shape,
  Vector3,
  type DirectionalLight,
  type Group,
} from 'three';
import { useQuality } from '../core/quality';
import { GlowSprite } from '../fx/glow';
import { Material } from '../materials/Material';
import { FONT_SANS, fitText, getNoiseTexture, useCanvasTexture } from '../materials/textures';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta, PartProps, Vec3 } from '../types';
import {
  HOUSE,
  PANEL,
  PANEL_LIFT,
  TANK,
  onSlope,
  panelSpot,
  ridgeHeight,
  slopeLength,
  towerTop,
} from './_solar-house-layout';
import { MEAN_DAY, daylight, sunPosition, sunVector } from './_sun-position';

export interface SceneSolarHouseProps {
  /** Latitude in degrees (south is negative). */
  latitude?: number;
  /** Month, 1 to 12. */
  month?: number;
  /** Solar time, 0 to 24. */
  hour?: number;
  /** Azimuth the panels look to: north 0, east 90, south 180, west 270. */
  facing?: number;
  /** Slope of the roof (degrees). */
  tilt?: number;
  /** Panels on the roof. */
  panels?: number;
  /** The water tank next to the panels. */
  tank?: boolean;
}

const num = (v: unknown, lo: number, hi: number, fallback: number) => {
  const n = Number(v);
  return v === undefined || !Number.isFinite(n) ? fallback : Math.min(hi, Math.max(lo, n));
};

function read(props: PartProps) {
  const p = { ...meta.defaults, ...props };
  const tank = p.tank !== false && p.tank !== 'false';
  return {
    latitude: num(p.latitude, -34, 5, -23.55),
    month: Math.round(num(p.month, 1, 12, 6)),
    hour: num(p.hour, 0, 24, 12),
    facing: num(p.facing, 0, 360, 0),
    tilt: num(p.tilt, 10, 35, 20),
    panels: Math.round(num(p.panels, 2, tank ? 8 : 10, 8)),
    tank,
  };
}

const FACING_NAMES: Record<number, string> = { 0: 'norte', 90: 'leste', 180: 'sul', 270: 'oeste' };
const MONTH_NAMES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];
const clock = (hour: number) =>
  `${Math.floor(hour)} h${hour % 1 ? ` ${Math.round((hour % 1) * 60)}` : ''}`;

export const meta: PartMeta = {
  id: 'scene-solar-house',
  label: 'Casa com painéis solares',
  category: 'energia',
  summary:
    'Uma casa em tamanho real com painéis no telhado, a caixa d’água ao lado e o sol na posição certa para a latitude, o mês e a hora.',
  defaults: { latitude: -23.55, month: 6, hour: 15, facing: 0, tilt: 20, panels: 8, tank: true },
  controls: {
    month: { kind: 'number', label: 'Mês', min: 1, max: 12, step: 1 },
    hour: { kind: 'number', label: 'Hora solar', min: 5, max: 19, step: 0.5, unit: 'h' },
    latitude: { kind: 'number', label: 'Latitude', min: -34, max: 5, step: 0.05, unit: '°' },
    facing: {
      kind: 'select',
      label: 'Telhado voltado para',
      options: [
        { value: 0, label: 'Norte' },
        { value: 90, label: 'Leste' },
        { value: 180, label: 'Sul' },
        { value: 270, label: 'Oeste' },
      ],
    },
    tilt: { kind: 'number', label: 'Inclinação', min: 10, max: 35, step: 1, unit: '°' },
    panels: { kind: 'number', label: 'Painéis', min: 2, max: 8, step: 1 },
    tank: { kind: 'toggle', label: 'Caixa d’água' },
  },
  describe: (props) => {
    const p = read(props);
    const sun = sunPosition(p.latitude, MEAN_DAY[p.month - 1]!, p.hour);
    const where =
      sun.altitude > 0
        ? `O sol está a ${Math.round(sun.altitude)}° de altura, no azimute ${Math.round(sun.azimuth)}°.`
        : 'O sol está abaixo do horizonte.';
    return `Casa com ${p.panels} painéis no telhado voltado para o ${FACING_NAMES[p.facing] ?? `azimute ${p.facing}°`}, com inclinação de ${p.tilt}°, em ${MONTH_NAMES[p.month - 1]} às ${clock(p.hour)}. ${where}${p.tank ? ' Uma caixa d’água fica ao lado dos painéis.' : ''}`;
  },
  view: [0.55, 0.62, 1],
};

// ---------------------------------------------------------------------------

/** Cells of one 60-cell module in portrait, 6 × 10, with the gaps of the backsheet. */
function usePanelTexture() {
  return useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#e9edf0';
      ctx.fillRect(0, 0, w, h);
      const cw = w / 6;
      const ch = h / 10;
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 10; j++) {
          ctx.fillStyle = '#16213a';
          ctx.fillRect(i * cw + 1.5, j * ch + 1.5, cw - 3, ch - 3);
          ctx.fillStyle = 'rgba(200,206,220,0.55)';
          for (let k = 1; k < 4; k++) ctx.fillRect(i * cw + (k * cw) / 4, j * ch + 1.5, 1, ch - 3);
        }
    },
    'solar-house-cells',
    { width: 384, height: 640 },
  );
}

/** Two shallow waves per row of clay tiles, painted and used as relief. */
function useTileTexture() {
  return useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#b45c38';
      ctx.fillRect(0, 0, w, h);
      for (let r = 0; r < 4; r++)
        for (let c = 0; c < 4; c++) {
          const x = (c * w) / 4;
          const y = (r * h) / 4;
          const g = ctx.createLinearGradient(x, 0, x + w / 4, 0);
          g.addColorStop(0, 'rgba(60,20,8,0.45)');
          g.addColorStop(0.45, 'rgba(255,190,150,0.25)');
          g.addColorStop(1, 'rgba(60,20,8,0.45)');
          ctx.fillStyle = g;
          ctx.fillRect(x, y, w / 4, h / 4);
          ctx.fillStyle = 'rgba(30,8,2,0.55)';
          ctx.fillRect(x, y + h / 4 - 4, w / 4, 4);
        }
    },
    'solar-house-tiles',
    { width: 256, height: 256, repeat: true },
  );
}

function useCompassTexture() {
  return useCanvasTexture(
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.translate(w / 2, h / 2);
      ctx.strokeStyle = '#3f4a57';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 0, w * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#c22a1f';
      ctx.beginPath();
      ctx.moveTo(0, -w * 0.3);
      ctx.lineTo(w * 0.07, 0);
      ctx.lineTo(-w * 0.07, 0);
      ctx.fill();
      ctx.fillStyle = '#5b6672';
      ctx.beginPath();
      ctx.moveTo(0, w * 0.3);
      ctx.lineTo(w * 0.07, 0);
      ctx.lineTo(-w * 0.07, 0);
      ctx.fill();
      ctx.fillStyle = '#c22a1f';
      fitText(ctx, 'N', 0, -w * 0.42, w * 0.2, w * 0.15, { weight: 800 });
      ctx.fillStyle = '#3f4a57';
      for (const [t, x, y] of [
        ['S', 0, 0.42],
        ['L', 0.42, 0],
        ['O', -0.42, 0],
      ] as const)
        fitText(ctx, t, x * w, y * w, w * 0.2, w * 0.13, { weight: 700 });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    },
    'solar-house-compass',
    { width: 512, height: 512, fonts: [`800 40px ${FONT_SANS}`] },
  );
}

/** A slope quad from the ridge to the eaves, on the side `side` (+1 front, −1 back). */
function slopeGeometry(tilt: number, side: 1 | -1, drop: number): BufferGeometry {
  const half = HOUSE.length / 2 + HOUSE.overhang;
  const down = slopeLength(tilt);
  const [, y0, z0] = onSlope(0, 0, -drop, tilt);
  const [, y1, z1] = onSlope(0, down, -drop, tilt);
  const g = new BufferGeometry();
  const p = [
    [-half, y0, side * z0],
    [half, y0, side * z0],
    [half, y1, side * z1],
    [-half, y1, side * z1],
  ];
  const order = side === 1 ? [0, 3, 1, 1, 3, 2] : [0, 1, 3, 1, 2, 3];
  const uv = [
    [0, 0],
    [(2 * half) / 1200, 0],
    [(2 * half) / 1200, down / 1300],
    [0, down / 1300],
  ];
  g.setAttribute(
    'position',
    new Float32BufferAttribute(
      order.flatMap((i) => p[i]!),
      3,
    ),
  );
  g.setAttribute(
    'uv',
    new Float32BufferAttribute(
      order.flatMap((i) => uv[i]!),
      2,
    ),
  );
  g.computeVertexNormals();
  return g;
}

/** The two gable walls under the ridge. */
function gableGeometry(tilt: number): BufferGeometry {
  const rise = ridgeHeight(tilt) - HOUSE.eaves - 90;
  const shape = new Shape();
  shape.moveTo(-HOUSE.depth / 2, 0);
  shape.lineTo(HOUSE.depth / 2, 0);
  shape.lineTo(0, rise);
  shape.closePath();
  const g = new ExtrudeGeometry(shape, { depth: HOUSE.length - 40, bevelEnabled: false });
  g.translate(0, 0, -(HOUSE.length - 40) / 2);
  g.rotateY(Math.PI / 2);
  g.translate(0, HOUSE.eaves, 0);
  return g;
}

/** Path of the sun during the day, as a thin line (not counted when framing). */
function useSunPath(latitude: number, day: number, facing: number, radius: number) {
  const line = useMemo(() => {
    const { rise, set } = daylight(latitude, day);
    const points = Array.from({ length: 49 }, (_, i) => {
      const [x, y, z] = sunVector(
        sunPosition(latitude, day, rise + ((set - rise) * i) / 48),
        facing,
      );
      return new Vector3(x * radius, Math.max(0, y * radius), z * radius);
    });
    const g = new BufferGeometry().setFromPoints(new CatmullRomCurve3(points).getPoints(96));
    return new Line(
      g,
      new LineBasicMaterial({ color: '#e8a317', transparent: true, opacity: 0.8 }),
    );
  }, [latitude, day, facing, radius]);
  useEffect(
    () => () => {
      line.geometry.dispose();
      line.material.dispose();
    },
    [line],
  );
  return line;
}

/** Turns on shadow maps and dims the studio light by how low the sun is. */
function useDaylight(root: React.RefObject<Group | null>, level: number) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  const low = useQuality((s) => s.level === 'baixa');

  useEffect(() => {
    gl.shadowMap.enabled = !low;
    gl.shadowMap.type = PCFShadowMap;
    gl.shadowMap.needsUpdate = true;
    invalidate();
  }, [gl, low, invalidate]);

  useEffect(() => {
    const before = scene.environmentIntensity;
    scene.environmentIntensity = before * level;
    invalidate();
    return () => {
      scene.environmentIntensity = before;
    };
  }, [scene, level, invalidate]);

  useFrame(() => {
    root.current?.traverse((o) => {
      if (!(o instanceof Mesh) || o.userData.shadowSet) return;
      o.castShadow = o.receiveShadow = true;
      o.userData.shadowSet = true;
    });
  });
}

function Box({
  size,
  position,
  color,
  roughness = 0.9,
}: {
  size: Vec3;
  position: Vec3;
  color: string;
  roughness?: number;
}) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <Material color={color} roughness={roughness} roughnessMap={getNoiseTexture()} />
    </mesh>
  );
}

const SUN_RADIUS = 7600;

export default function SceneSolarHouse(props: SceneSolarHouseProps) {
  const p = read(props as PartProps);
  const day = MEAN_DAY[p.month - 1]!;
  const sun = sunPosition(p.latitude, day, p.hour);
  const dir = sunVector(sun, p.facing);
  const up = sun.altitude > 0;
  const strength = up ? Math.min(1, Math.sin((sun.altitude * Math.PI) / 180) * 1.6) : 0;

  const root = useRef<Group>(null);
  const light = useRef<DirectionalLight>(null);
  useDaylight(root, 0.3 + 0.55 * strength);

  const front = useDisposable(() => slopeGeometry(p.tilt, 1, 0), [p.tilt]);
  const back = useDisposable(() => slopeGeometry(p.tilt, -1, 0), [p.tilt]);
  const under = useDisposable(() => slopeGeometry(p.tilt, 1, 80), [p.tilt]);
  const underBack = useDisposable(() => slopeGeometry(p.tilt, -1, 80), [p.tilt]);
  const gable = useDisposable(() => gableGeometry(p.tilt), [p.tilt]);
  const tiles = useTileTexture();
  const cells = usePanelTexture();
  const compass = useCompassTexture();
  const path = useSunPath(p.latitude, day, p.facing, SUN_RADIUS);

  const tilt = (p.tilt * Math.PI) / 180;
  const ridge = ridgeHeight(p.tilt);
  const tank = towerTop(p.tilt);
  // North in the house's frame, to turn the compass rose.
  const [nx, , nz] = sunVector({ altitude: 0, azimuth: 0 }, p.facing);

  return (
    <group ref={root}>
      {/* Lawn and the pavement around the house. */}
      <Box size={[13200, 40, 11000]} position={[0, -40, 300]} color="#66813f" roughness={1} />
      <Box
        size={[HOUSE.length + 900, 30, HOUSE.depth + 900]}
        position={[0, -12, 0]}
        color="#b7b2a8"
      />
      <mesh position={[5300, -14, 4300]} rotation={[-Math.PI / 2, 0, Math.atan2(-nx, -nz)]}>
        <planeGeometry args={[1900, 1900]} />
        <Material color="#ffffff" map={compass} transparent depthWrite={false} roughness={0.9} />
      </mesh>

      {/* Walls, door and windows. */}
      <Box
        size={[HOUSE.length, HOUSE.eaves, HOUSE.depth]}
        position={[0, HOUSE.eaves / 2, 0]}
        color="#e8dfcd"
      />
      <mesh geometry={gable}>
        <Material color="#e8dfcd" roughness={0.9} roughnessMap={getNoiseTexture()} />
      </mesh>
      <Box size={[900, 2100, 40]} position={[0, 1050, HOUSE.depth / 2 + 20]} color="#6d4a2f" />
      {[-2500, 2500].map((x) => (
        <group key={x} position={[x, 1500, HOUSE.depth / 2 + 18]}>
          <Box size={[1500, 1100, 30]} position={[0, 0, 0]} color="#f4f4f2" roughness={0.5} />
          <Box size={[1380, 980, 36]} position={[0, 0, 4]} color="#35495e" roughness={0.15} />
          <Box size={[40, 980, 46]} position={[0, 0, 6]} color="#f4f4f2" roughness={0.5} />
        </group>
      ))}

      {/* Roof: tiles outside, boards under them, ridge. */}
      {[front, back].map((g, i) => (
        <mesh key={i} geometry={g}>
          <Material color="#ffffff" map={tiles} bumpMap={tiles} bumpScale={18} roughness={0.85} />
        </mesh>
      ))}
      {[under, underBack].map((g, i) => (
        <mesh key={i} geometry={g}>
          <Material color="#7a5535" roughness={0.8} side={2} />
        </mesh>
      ))}
      <mesh position={[0, ridge + 20, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[80, 80, HOUSE.length + 2 * HOUSE.overhang, 14]} />
        <Material color="#9c4c2e" roughness={0.85} />
      </mesh>

      {/* Panels with their rails. */}
      {Array.from({ length: p.panels }, (_, i) => {
        const spot = panelSpot(i, p.panels, p.tank);
        return (
          <group
            key={i}
            position={onSlope(spot.x, spot.down, PANEL_LIFT, p.tilt)}
            rotation={[tilt, 0, 0]}
          >
            <mesh position={[0, -PANEL.height / 2, 0]}>
              <boxGeometry args={[PANEL.width, PANEL.height, PANEL.length]} />
              <Material preset="aluminum" />
            </mesh>
            <mesh position={[0, 1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[PANEL.width - 34, PANEL.length - 34]} />
              <Material color="#ffffff" map={cells} roughness={0.22} metalness={0.15} />
            </mesh>
            {[-PANEL.length / 4, PANEL.length / 4].map((z) => (
              <mesh key={z} position={[0, -PANEL.height - 25, z]}>
                <boxGeometry args={[PANEL.width + PANEL.gap + 40, 40, 40]} />
                <Material preset="steel" />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* Water tank on its masonry tower. */}
      {p.tank && (
        <group position={[TANK.x, 0, TANK.z]}>
          <Box size={[TANK.tower, tank, TANK.tower]} position={[0, tank / 2, 0]} color="#ddd3bf" />
          <Box
            size={[TANK.tower + 140, 70, TANK.tower + 140]}
            position={[0, tank - 35, 0]}
            color="#b9b2a2"
          />
          <mesh position={[0, tank + TANK.height / 2, 0]}>
            <cylinderGeometry args={[TANK.radius, TANK.radius * 0.9, TANK.height, 40]} />
            <Material color="#2f6db3" roughness={0.45} />
          </mesh>
          <mesh position={[0, tank + TANK.height + 45, 0]}>
            <cylinderGeometry args={[TANK.radius * 0.45, TANK.radius * 1.03, 90, 40]} />
            <Material color="#2a619f" roughness={0.45} />
          </mesh>
        </group>
      )}

      {/* The sun, its path and its light. */}
      <primitive object={path} />
      {up && (
        <GlowSprite
          always
          color="#ffc845"
          intensity={1}
          size={1500}
          position={[dir[0] * SUN_RADIUS, dir[1] * SUN_RADIUS, dir[2] * SUN_RADIUS]}
        />
      )}
      <directionalLight
        ref={light}
        position={[dir[0] * 16000, Math.max(dir[1], 0.02) * 16000, dir[2] * 16000]}
        intensity={3.4 * strength}
        color={sun.altitude < 15 ? '#ffb070' : '#fff1dc'}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-7600}
        shadow-camera-right={7600}
        shadow-camera-top={7600}
        shadow-camera-bottom={-7600}
        shadow-camera-near={6000}
        shadow-camera-far={28000}
        shadow-bias={-0.0004}
        shadow-normalBias={24}
      />
    </group>
  );
}
