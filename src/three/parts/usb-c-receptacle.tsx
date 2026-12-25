/**
 * USB-C receptacle of a phone, enlarged view of the real part: the steel
 * shell is 8,94 × 3,26 mm at the opening and about 7,4 mm deep (USB Type-C
 * specification and the drawings of common mid-mount receptacles). Inside,
 * the plastic tongue carries 12 contacts on each face at 0,5 mm pitch, with
 * a metal mid-plate between the two rows. Seen into the opening, row A
 * reads A1 to A12 from left to right: GND, TX1+, TX1−, VBUS, CC1, D+, D−,
 * SBU1, VBUS, RX2−, RX2+, GND. Row B, on the other face, mirrors it, so the
 * plug works either way up.
 *
 * `dirt` packs pocket lint at the bottom of the opening, the most common
 * reason a phone charges only with the cable held at an angle.
 */
import { useEffect, useMemo } from 'react';
import { ExtrudeGeometry, Path, Shape } from 'three';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import type { PartAnnotation, PartMeta, PartProps } from '../types';

export interface UsbCReceptacleProps {
  dirt?: boolean;
}

const SHELL = { w: 8.94, h: 3.26, depth: 7.4, wall: 0.25 };
const TONGUE = { w: 6.2, t: 0.7, depth: 4.6 };
const PITCH = 0.5;
const PINS = [
  'GND',
  'TX1+',
  'TX1−',
  'VBUS',
  'CC1',
  'D+',
  'D−',
  'SBU1',
  'VBUS',
  'RX2−',
  'RX2+',
  'GND',
];
const CY = SHELL.h / 2;

/** Stadium outline (x, y) centred at the origin. */
function stadium(w: number, h: number, path: Path) {
  const r = h / 2;
  const x = w / 2 - r;
  path.moveTo(-x, -r);
  path.lineTo(x, -r);
  path.absarc(x, 0, r, -Math.PI / 2, Math.PI / 2, false);
  path.lineTo(-x, r);
  path.absarc(-x, 0, r, Math.PI / 2, (Math.PI * 3) / 2, false);
}

/** x of contact `i` (0 = A1) as seen looking into the opening (+z towards the viewer). */
const pinX = (i: number) => (i - 5.5) * PITCH;

const resolve = (props: PartProps) => ({ dirt: Boolean({ ...meta.defaults, ...props }.dirt) });

export const meta: PartMeta = {
  id: 'usb-c-receptacle',
  label: 'Conector USB-C (fêmea)',
  category: 'conexoes',
  summary:
    'Conector USB-C de celular ampliado: carcaça de aço de 8,94 × 3,26 mm, língua de plástico com 12 contatos em cada face e a placa de metal no meio. Mostra onde ficam VBUS, CC, D+ e D− e o terra.',
  defaults: { dirt: false },
  controls: { dirt: { kind: 'toggle', label: 'Fiapos de bolso no fundo' } },
  annotations: (props) => {
    const p = resolve(props);
    const list: PartAnnotation[] = [
      { at: [0, 0, 0], anchor: 'usb-vbus', text: 'VBUS (A4 e A9): os 5 V a 20 V da carga' },
      { at: [0, 0, 0], anchor: 'usb-cc', text: 'CC1 (A5): combina a corrente e o lado do cabo' },
      { at: [0, 0, 0], anchor: 'usb-data', text: 'D+ e D− (A6 e A7): dados do USB 2.0' },
      { at: [0, 0, 0], anchor: 'usb-gnd', text: 'Terra (A1 e A12), nas pontas' },
      {
        at: [0, 0, 0],
        anchor: 'usb-shell',
        text: 'Carcaça de aço, ligada ao terra',
        exploded: true,
      },
      {
        at: [0, 0, 0],
        anchor: 'usb-tongue',
        text: 'Língua: a fileira B fica na outra face',
        exploded: true,
      },
    ];
    if (p.dirt)
      list.push({
        at: [0, 0, 0],
        anchor: 'usb-dirt',
        text: 'Fiapos prensados no fundo: o plugue não entra até o fim',
      });
    return list;
  },
  explode: true,
  cutaway: true,
  cut: { normal: [0, 0, -1], through: [0, 0, -1.2] },
  describe: (props) => {
    const p = resolve(props);
    return [
      'Conector USB-C fêmea, ampliado. Carcaça de aço em forma de pílula, com 8,94 mm de largura e 3,26 mm de altura na boca.',
      'Dentro, uma língua de plástico preto com 12 contatos dourados em cada face, a 0,5 mm uns dos outros: terra nas pontas, VBUS no quarto e no nono, CC1 no quinto, e D+ e D− no meio.',
      p.dirt
        ? 'Há fiapos cinzentos prensados no fundo da boca, que impedem o plugue de entrar até o fim.'
        : '',
    ]
      .filter(Boolean)
      .join(' ');
  },
  view: [0.35, 0.45, 1],
  ground: 'nenhum',
};

export default function UsbCReceptacle(props: UsbCReceptacleProps) {
  const p = resolve(props as PartProps);
  const shell = useMemo(() => {
    const s = new Shape();
    stadium(SHELL.w, SHELL.h, s);
    const hole = new Path();
    stadium(SHELL.w - 2 * SHELL.wall, SHELL.h - 2 * SHELL.wall, hole);
    s.holes.push(hole);
    const g = new ExtrudeGeometry(s, {
      depth: SHELL.depth,
      bevelEnabled: false,
      curveSegments: 24,
    });
    g.translate(0, CY, -SHELL.depth / 2);
    return g;
  }, []);
  const back = useMemo(() => {
    const s = new Shape();
    stadium(SHELL.w, SHELL.h, s);
    const g = new ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false, curveSegments: 24 });
    g.translate(0, CY, -SHELL.depth / 2);
    return g;
  }, []);
  useEffect(
    () => () => {
      shell.dispose();
      back.dispose();
    },
    [shell, back],
  );
  const front = SHELL.depth / 2;
  const tongueZ = front - 0.6 - TONGUE.depth / 2;

  return (
    <group>
      <Explode offset={[0, 6, -2]}>
        <mesh geometry={shell}>
          <Material
            preset="steel"
            color="#c9cdd1"
            metalness={1}
            roughness={0.28}
            clip
            cutColor="#9aa0a5"
          />
        </mesh>
        {/* Rear tabs soldered to the board. */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * (SHELL.w / 2 + 0.4), 0.15, -1]}>
            <boxGeometry args={[0.9, 0.3, 2.4]} />
            <Material preset="steel" color="#c9cdd1" />
          </mesh>
        ))}
        <Anchor name="usb-shell" position={[SHELL.w / 2 - 1, SHELL.h + 0.2, 0]} />
      </Explode>
      <mesh geometry={back}>
        <Material preset="absBlack" color="#151618" />
      </mesh>
      <Explode offset={[0, 0, 4]}>
        {/* Tongue with the mid-plate between the rows. */}
        <mesh position={[0, CY, tongueZ]}>
          <boxGeometry args={[TONGUE.w, TONGUE.t, TONGUE.depth]} />
          <Material preset="absBlack" color="#17181a" roughness={0.5} clip />
        </mesh>
        <mesh position={[0, CY, tongueZ - 0.2]}>
          <boxGeometry args={[TONGUE.w + 0.3, 0.12, TONGUE.depth - 0.6]} />
          <Material preset="steel" color="#b9bec2" clip />
        </mesh>
        {/* Base of the tongue, back to the shell's rear wall. */}
        <mesh position={[0, CY, -SHELL.depth / 2 + 0.9]}>
          <boxGeometry args={[SHELL.w - 0.8, SHELL.h - 0.8, 1.2]} />
          <Material preset="absBlack" color="#17181a" />
        </mesh>
        {PINS.map((name, i) =>
          [1, -1].map((face) => (
            <mesh
              key={`${i}-${face}`}
              position={[
                face > 0 ? pinX(i) : -pinX(i),
                CY + face * (TONGUE.t / 2 + 0.02),
                tongueZ + 0.3,
              ]}
            >
              <boxGeometry args={[0.25, 0.04, TONGUE.depth - 1]} />
              <Material preset="gold" />
            </mesh>
          )),
        )}
        {/* Board legs behind. */}
        {PINS.map((_, i) => (
          <mesh key={i} position={[pinX(i), 0.08, -SHELL.depth / 2 - 0.5]}>
            <boxGeometry args={[0.25, 0.16, 1]} />
            <Material preset="gold" />
          </mesh>
        ))}
        <Anchor name="usb-gnd" position={[pinX(0), CY + 0.4, tongueZ + 1.5]} />
        <Anchor name="usb-vbus" position={[pinX(3), CY + 0.4, tongueZ + 1.5]} />
        <Anchor name="usb-cc" position={[pinX(4), CY + 0.4, tongueZ + 1.5]} />
        <Anchor name="usb-data" position={[pinX(5.5), CY + 0.4, tongueZ + 1.5]} />
        <Anchor name="usb-tongue" position={[TONGUE.w / 2, CY - 0.4, tongueZ]} />
      </Explode>
      {p.dirt && (
        <group>
          <mesh
            position={[0, CY, -SHELL.depth / 2 + 1.9]}
            scale={[SHELL.w / 2 - 0.4, SHELL.h / 2 - 0.4, 0.7]}
          >
            <sphereGeometry args={[1, 20, 12]} />
            <Material color="#7d7a74" roughness={1} metalness={0} />
          </mesh>
          <Anchor name="usb-dirt" position={[-2, CY, -SHELL.depth / 2 + 2.4]} />
        </group>
      )}
    </group>
  );
}
