/**
 * What the parts stand on: the wooden bench top (a photographed oak surface)
 * or the antistatic mat of an electronics bench. It
 * receives the cast shadows and fades into the background, so a part looks
 * put down on a bench instead of floating. Seen from below it disappears
 * (single sided), which keeps the underside of boards visible.
 */
import { useLoader } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import {
  CanvasTexture,
  LinearSRGBColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
} from 'three';
import { withBase } from '../../lib/url';
import { QUALITY, useQuality } from './quality';

export type Surface = 'madeira' | 'tapete';

/** Size of one repeat of the wood (mm): real scale for bench sized content. */
const TILE = 420;

const url = (name: string) => withBase(`texturas/bancada-${name}.webp`);

function fadeTexture(): Texture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;
  const gradient = ctx.createRadialGradient(c, c, 0, c, c, c);
  // Smooth falloff: no visible rim where the table meets the background.
  for (let i = 0; i <= 16; i++) {
    const r = i / 16;
    const t = Math.min(1, Math.max(0, (r - 0.15) / 0.85));
    const v = Math.round(255 * (1 - t * t * (3 - 2 * t)));
    gradient.addColorStop(r, `rgb(${v},${v},${v})`);
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const map = new CanvasTexture(canvas);
  map.colorSpace = LinearSRGBColorSpace;
  return map;
}

export interface TabletopProps {
  /** Height of the surface. */
  y: number;
  /** Radius where the surface has fully faded out. */
  radius: number;
  dark: boolean;
}

/** One repeat of the mat: 50 mm, with a line every 10 mm (real scale). */
const MAT_TILE = 50;

let matTexture: Texture | null = null;

/** Antistatic silicone mat: blue-grey, fine grain, printed 10 mm grid. */
function getMatTexture(): Texture {
  if (matTexture) return matTexture;
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#43515b';
  ctx.fillRect(0, 0, size, size);
  const image = ctx.getImageData(0, 0, size, size);
  let seed = 11;
  for (let i = 0; i < image.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const n = (seed / 2147483647 - 0.5) * 13;
    for (let c = 0; c < 3; c++) image.data[i + c] = image.data[i + c]! + n;
  }
  ctx.putImageData(image, 0, 0);
  for (let k = 0; k < 5; k++) {
    const at = ((k + 0.5) / 5) * size;
    ctx.strokeStyle = k === 2 ? 'rgba(226,236,240,0.42)' : 'rgba(226,236,240,0.17)';
    ctx.lineWidth = k === 2 ? 5 : 3;
    ctx.beginPath();
    ctx.moveTo(at, 0);
    ctx.lineTo(at, size);
    ctx.moveTo(0, at);
    ctx.lineTo(size, at);
    ctx.stroke();
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.wrapS = map.wrapT = RepeatWrapping;
  map.anisotropy = 16;
  matTexture = map;
  return map;
}

/**
 * The bench mat of the electronics lessons. The 10 mm grid is at real scale,
 * so it also tells the student how big the part is.
 */
function Mat({ y, radius, dark }: TabletopProps) {
  const fade = useMemo(() => fadeTexture(), []);
  const map = useMemo(() => {
    const own = getMatTexture().clone();
    own.repeat.setScalar((radius * 2) / MAT_TILE);
    own.center.set(0.5, 0.5);
    own.needsUpdate = true;
    return own;
  }, [radius]);
  useEffect(() => () => map.dispose(), [map]);
  useEffect(() => () => fade.dispose(), [fade]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow renderOrder={-10}>
      <planeGeometry args={[radius * 2, radius * 2]} />
      <meshStandardMaterial
        map={map}
        alphaMap={fade}
        color={dark ? '#6f767b' : '#e4e7e9'}
        roughness={0.82}
        metalness={0}
        envMapIntensity={dark ? 0.5 : 0.9}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}

export function Tabletop({ surface = 'madeira', ...props }: TabletopProps & { surface?: Surface }) {
  return surface === 'tapete' ? <Mat {...props} /> : <Wood {...props} />;
}

function Wood({ y, radius, dark }: TabletopProps) {
  const detailed = useQuality((s) => QUALITY[s.level].surfaceDetail);
  const maps = useLoader(TextureLoader, [url('cor'), ...(detailed ? [url('rugosidade')] : [])]);
  const fade = useMemo(() => fadeTexture(), []);
  useEffect(() => () => fade.dispose(), [fade]);

  // Tiny parts would show a few blurred fibres at real scale: the grain
  // shrinks with them, down to a quarter.
  const tile = Math.min(TILE, Math.max(TILE / 4, radius * 0.9));
  const [color, rough] = useMemo(
    () =>
      maps.map((source, i) => {
        const map = source.clone();
        map.colorSpace = i === 0 ? SRGBColorSpace : LinearSRGBColorSpace;
        map.wrapS = map.wrapT = RepeatWrapping;
        map.repeat.setScalar((radius * 2) / tile);
        map.center.set(0.5, 0.5);
        map.rotation = Math.PI / 2;
        map.anisotropy = 8;
        map.needsUpdate = true;
        return map;
      }),
    [maps, radius, tile],
  );
  useEffect(
    () => () => {
      for (const map of [color, rough]) map?.dispose();
    },
    [color, rough],
  );

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow renderOrder={-10}>
      <planeGeometry args={[radius * 2, radius * 2]} />
      <meshStandardMaterial
        key={detailed ? 'detalhe' : 'simples'}
        map={color}
        roughnessMap={rough ?? null}
        alphaMap={fade}
        color={dark ? '#5a5048' : '#d8d2ca'}
        roughness={detailed ? 1 : 0.6}
        metalness={0}
        envMapIntensity={dark ? 0.5 : 1}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}
