/**
 * 4 inch (102 mm) full-range loudspeaker, cone facing up: stamped steel basket
 * with six arms, ferrite ring magnet between two steel plates, centre pole,
 * voice coil of enamelled copper on its former in the gap, corrugated spider,
 * paper cone with a rubber surround and a dust cap, and the two solder tags.
 * Typical dimensions of small drivers. Playing: the moving assembly vibrates
 * (exaggerated and slowed so it shows). Cutaway: half of the parts removed.
 */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { DoubleSide, type Group } from 'three';
import { useReducedMotion } from '../core/motion';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import { getNoiseTexture } from '../materials/textures';
import type { PartMeta } from '../types';
import { lathe, scaleUv, useGeometrySet, useTurnsTexture } from './_power-shared';

export interface LoudspeakerProps {
  /** Sounding: the cone moves. */
  playing?: boolean;
}

const ARMS = 6;

export const meta: PartMeta = {
  id: 'loudspeaker',
  label: 'Alto-falante',
  category: 'saidas',
  summary:
    'Alto-falante de 4 polegadas, por fora e por dentro: ímã, bobina móvel, aranha, cone e suspensão.',
  defaults: { playing: false },
  controls: { playing: { kind: 'toggle', label: 'Tocando' } },
  annotations: [
    { at: [-36, 41, 14], text: 'Cone de papel: empurra o ar', exploded: false },
    { at: [46, 43, 8], text: 'Suspensão de borracha na borda', exploded: false },
    { at: [-30, 9, 18], text: 'Ímã de ferrite, em anel', exploded: false },
    { at: [33, 24, 20], text: 'Carcaça de aço', exploded: false },
    {
      at: [0, 0, 0],
      text: 'Calota: protege o entreferro da poeira',
      anchor: 'cap',
      exploded: true,
    },
    { at: [0, 0, 0], text: 'Cone e suspensão', anchor: 'cone', exploded: true },
    { at: [0, 0, 0], text: 'Bobina móvel: recebe o sinal', anchor: 'coil', exploded: true },
    { at: [0, 0, 0], text: 'Aranha: centraliza a bobina', anchor: 'spider', exploded: true },
    { at: [0, 0, 0], text: 'Ímã e placas de aço', anchor: 'magnet', exploded: true },
  ],
  explode: true,
  cutaway: true,
  animated: (p) => Boolean(p.playing),
  describe: (p) =>
    `Alto-falante de 4 polegadas com o cone para cima: carcaça de aço com seis braços, ímã de ferrite em anel atrás, bobina de cobre no entreferro, aranha ondulada, cone de papel com borda de borracha e calota no centro.${p.playing ? ' Está tocando: a bobina e o cone vibram.' : ''}`,
  view: [0.6, 1, 1.3],
};

/** A closed ring of rectangular section, for plates and magnets. */
const ring = (inner: number, outer: number, y0: number, y1: number) =>
  lathe(
    [
      [inner, y0],
      [outer, y0],
      [outer, y1],
      [inner, y1],
      [inner, y0],
    ],
    64,
  );

/** A corrugated annulus (spider): radius from a to b, waves of the given height. */
function corrugated(a: number, b: number, y: number, height: number, waves: number) {
  const n = waves * 8;
  const profile: [number, number][] = [];
  for (let k = 0; k <= n; k++)
    profile.push([a + ((b - a) * k) / n, y + height * Math.sin((2 * Math.PI * waves * k) / n)]);
  return lathe(profile, 64);
}

export default function Loudspeaker(props: LoudspeakerProps) {
  const p = { ...meta.defaults, ...props } as Required<LoudspeakerProps>;
  const noise = getNoiseTexture();
  const turns = useTurnsTexture('color', '#b4582c');
  const geo = useGeometrySet(() => {
    const backPlate = ring(0.01, 32, 0, 4);
    const pole = ring(0.01, 12, 4, 17);
    const magnet = ring(17, 35, 4, 13);
    const topPlate = ring(13.6, 32, 13, 17);
    const seat = ring(27, 33, 17, 19);
    const flange = ring(48.5, 53, 39, 41);
    const former = ring(12.4, 12.8, 12, 30);
    const coil = scaleUv(ring(12.8, 13.3, 12.5, 19.5), 1, 7);
    const spider = corrugated(12.8, 30, 23, 0.9, 4);
    const cone = lathe(
      [
        [12.8, 27],
        [20, 29.6],
        [30, 34],
        [43, 41],
      ],
      72,
    );
    const roll: [number, number][] = [];
    for (let k = 0; k <= 12; k++) {
      const a = Math.PI * (1 - k / 12);
      roll.push([46 + 3 * Math.cos(a), 41 + 2.6 * Math.sin(a)]);
    }
    const surround = lathe(roll, 72);
    const cap: [number, number][] = [];
    for (let k = 0; k <= 10; k++) {
      const a = (Math.PI / 2) * (k / 10);
      cap.push([13 * Math.cos(a) + 0.01, 28.5 + 6 * Math.sin(a)]);
    }
    return {
      backPlate,
      pole,
      magnet,
      topPlate,
      seat,
      flange,
      former,
      coil,
      spider,
      cone,
      surround,
      cap: lathe(cap, 56),
    };
  }, []);

  // The moving assembly goes up and down while it sounds.
  const moving = useRef<Group>(null);
  const reduced = useReducedMotion();
  const clock = useRef(0);
  useFrame((_, dt) => {
    if (!moving.current) return;
    clock.current += Math.min(dt, 0.05);
    moving.current.position.y =
      p.playing && !reduced ? Math.sin(clock.current * 2 * Math.PI * 6) * 0.9 : 0;
  });

  // Arms from the seat (r 31, y 18) to the flange (r 50, y 40).
  const armLength = Math.hypot(19, 22);
  const armTilt = Math.atan2(19, 22);
  return (
    <group>
      <Explode offset={[0, -34, 0]}>
        <mesh geometry={geo.backPlate}>
          <Material preset="zinc" clip cutColor="#8f949a" />
        </mesh>
        <mesh geometry={geo.pole}>
          <Material preset="zinc" clip cutColor="#8f949a" />
        </mesh>
        <mesh geometry={geo.magnet}>
          <Material color="#2b2a2c" roughness={0.75} roughnessMap={noise} clip cutColor="#4a474b" />
        </mesh>
        <mesh geometry={geo.topPlate}>
          <Material preset="zinc" clip cutColor="#8f949a" />
        </mesh>
        <Anchor name="magnet" position={[35, 9, 0]} />
      </Explode>

      {/* Basket: seat, arms and flange, with the solder tags on one arm. */}
      <mesh geometry={geo.seat}>
        <Material color="#3a3d42" metalness={0.7} roughness={0.45} clip cutColor="#8f949a" />
      </mesh>
      <mesh geometry={geo.flange}>
        <Material color="#3a3d42" metalness={0.7} roughness={0.45} clip cutColor="#8f949a" />
      </mesh>
      {Array.from({ length: ARMS }, (_, k) => (
        <group key={k} rotation={[0, (2 * Math.PI * (k + 0.5)) / ARMS, 0]}>
          <mesh position={[40.5, 29, 0]} rotation={[0, 0, -armTilt]}>
            <boxGeometry args={[1.4, armLength, 9]} />
            <Material color="#3a3d42" metalness={0.7} roughness={0.45} clip cutColor="#8f949a" />
          </mesh>
        </group>
      ))}
      <group rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[37, 22, 0]}>
          <boxGeometry args={[2, 8, 16]} />
          <Material color="#8a5a2b" roughness={0.6} clip />
        </mesh>
        {[-4, 4].map((z) => (
          <mesh key={z} position={[40, 22, z]}>
            <boxGeometry args={[6, 0.6, 3]} />
            <Material preset="tin" clip />
          </mesh>
        ))}
      </group>

      <group ref={moving}>
        <Explode offset={[0, 14, 0]}>
          <mesh geometry={geo.former}>
            <Material color="#c9a86a" roughness={0.6} clip cutColor="#e0c48a" />
          </mesh>
          <mesh geometry={geo.coil}>
            <Material color="#ffffff" map={turns} metalness={0.6} roughness={0.4} clip />
          </mesh>
          <Anchor name="coil" position={[13.3, 16, 0]} />
        </Explode>
        <Explode offset={[0, 30, 0]}>
          <mesh geometry={geo.spider}>
            <Material color="#d9a441" roughness={0.9} side={DoubleSide} clip />
          </mesh>
          <Anchor name="spider" position={[24, 23.5, 0]} />
        </Explode>
        <Explode offset={[0, 52, 0]}>
          <mesh geometry={geo.cone}>
            <Material
              color="#33312f"
              roughness={0.92}
              roughnessMap={noise}
              side={DoubleSide}
              clip
            />
          </mesh>
          <mesh geometry={geo.surround}>
            <Material color="#171718" roughness={0.7} side={DoubleSide} clip />
          </mesh>
          <Anchor name="cone" position={[34, 36, 0]} />
        </Explode>
        <Explode offset={[0, 74, 0]}>
          <mesh geometry={geo.cap}>
            <Material color="#232224" roughness={0.6} side={DoubleSide} clip />
          </mesh>
          <Anchor name="cap" position={[0, 34.5, 0]} />
        </Explode>
      </group>
    </group>
  );
}
