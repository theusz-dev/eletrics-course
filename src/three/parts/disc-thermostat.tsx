/**
 * Snap-action disc thermostat (the ½" type used in coffee makers, sandwich
 * makers, dryers and heaters): an aluminium cap that touches the heated part,
 * a bimetal disc that snaps from domed to dished at the set temperature, a
 * ceramic pin that pushes the contact arm, and two 6,3 mm tabs. Normally
 * closed: hot opens it. Sizes from typical datasheets (cap Ø 16,5 mm, body
 * Ø 16 × 9 mm, mounting flange with holes 23,8 mm apart).
 */
import { useRef } from 'react';
import { BoxGeometry, CylinderGeometry, Shape, Path, type Group, type Mesh } from 'three';
import { formatNumber } from '../core/format';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import { FONT_SANS, fitText, useCanvasTexture } from '../materials/textures';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta } from '../types';
import { extrudeUp, mergeAll } from './_em-geometry';
import { Decal, useSmooth } from './_em-kit';
import { lathe } from './_power-shared';

export interface DiscThermostatProps {
  /** Opening temperature (°C). */
  opens?: number;
  /** Contact closed (cold). */
  closed?: boolean;
}

const CAP_R = 8.25;
const CAP_H = 4.2;
const BODY_TOP = 13.2;
const DISC_Y = 2.2;
const PIN_BOTTOM = 2.75;
const ARM_Y = 9.4;

export const meta: PartMeta = {
  id: 'disc-thermostat',
  label: 'Termostato de disco',
  category: 'sensores',
  summary:
    'Termostato bimetálico de disco, normalmente fechado: o disco estala ao chegar na temperatura gravada, empurra um pino e abre o contato.',
  defaults: { opens: 90, closed: true },
  controls: {
    opens: {
      kind: 'select',
      label: 'Abre em',
      options: [60, 90, 110, 140, 185].map((t) => ({ value: t, label: `${t} °C` })),
    },
    closed: { kind: 'toggle', label: 'Contato fechado (frio)' },
  },
  annotations: (p) => [
    { at: [0, 0, 0], anchor: 'capa', text: 'Capa de alumínio: encosta na peça que esquenta' },
    {
      at: [0, 0, 0],
      anchor: 'disco',
      text: p.closed
        ? 'Disco bimetálico frio, abaulado para baixo'
        : 'Disco bimetálico quente: estalou para cima',
      exploded: true,
    },
    {
      at: [0, 0, 0],
      anchor: 'pino',
      text: 'Pino de cerâmica: leva o movimento ao contato',
      exploded: true,
    },
    {
      at: [0, 0, 0],
      anchor: 'contato',
      text: p.closed ? 'Contato fechado: a corrente passa' : 'Contato aberto: a corrente para',
      exploded: true,
    },
    { at: [10, BODY_TOP + 5, 0], text: 'Terminais de encaixe de 6,3 mm', exploded: false },
  ],
  explode: true,
  cutaway: true,
  describe: (p) =>
    `Termostato de disco que abre a ${formatNumber(Number(p.opens))} °C, com capa de alumínio e dois terminais de encaixe. ${
      p.closed ? 'Frio, com o contato fechado.' : 'Quente, com o contato aberto.'
    }`,
  view: [0.7, 0.6, 1.4],
};

/** Shallow dome Ø 14,6 × 0,25 mm; +1 bulges up, −1 bulges down (scale in Y). */
function discGeometry() {
  const r = 7.3;
  const h = 0.55;
  const top: [number, number][] = [];
  const bottom: [number, number][] = [];
  for (let i = 0; i <= 10; i++) {
    const x = (r * i) / 10;
    const y = h * (1 - (x / r) ** 2);
    bottom.push([x, y - 0.12]);
    top.push([x, y + 0.12]);
  }
  return lathe([...bottom, ...top.reverse()], 48);
}

export default function DiscThermostat(props: DiscThermostatProps) {
  const p = { ...meta.defaults, ...props } as Required<DiscThermostatProps>;
  const disc = useRef<Mesh>(null);
  const pin = useRef<Group>(null);
  const arm = useRef<Group>(null);

  useSmooth(
    [p.closed ? 0 : 1],
    ([open = 0]) => {
      disc.current?.scale.set(1, -1 + 2 * open, 1);
      pin.current?.position.set(0, PIN_BOTTOM + 0.75 * open, 0);
      if (arm.current) arm.current.rotation.z = 0.13 * open;
    },
    26,
  );

  const cap = useDisposable(
    () =>
      lathe(
        [
          [0, 0],
          [CAP_R - 0.8, 0],
          [CAP_R - 0.2, 0.25],
          [CAP_R, 0.8],
          [CAP_R, CAP_H],
          [CAP_R - 0.45, CAP_H],
          [CAP_R - 0.45, 0.9],
          [CAP_R - 0.9, 0.45],
          [0, 0.45],
        ],
        64,
      ),
    [],
  );
  const flange = useDisposable(() => {
    const s = new Shape();
    const w = 15;
    const h = 4;
    s.moveTo(-w + h, -h);
    s.lineTo(w - h, -h);
    s.absarc(w - h, 0, h, -Math.PI / 2, Math.PI / 2, false);
    s.lineTo(-w + h, h);
    s.absarc(-w + h, 0, h, Math.PI / 2, Math.PI * 1.5, false);
    for (const x of [-11.9, 11.9]) {
      const hole = new Path();
      hole.absarc(x, 0, 1.7, 0, Math.PI * 2, true);
      s.holes.push(hole);
    }
    return extrudeUp(s, 0.6, 0.1, { curveSegments: 20 });
  }, []);
  const body = useDisposable(
    () =>
      lathe(
        [
          [CAP_R - 0.7, 3],
          [CAP_R - 0.55, 3.2],
          [CAP_R - 0.55, BODY_TOP - 0.6],
          [CAP_R - 1, BODY_TOP],
          [0, BODY_TOP],
          [0, BODY_TOP - 1.6],
          [CAP_R - 2.1, BODY_TOP - 1.6],
          [CAP_R - 2.1, 4.6],
          [1.4, 4.6],
          [1.4, 3],
          [CAP_R - 0.7, 3],
        ],
        64,
      ),
    [],
  );
  const domed = useDisposable(discGeometry, []);
  const armGeometry = useDisposable(
    () =>
      mergeAll([
        new BoxGeometry(9.4, 0.28, 3).translate(4.7, 0, 0),
        new CylinderGeometry(1.1, 1.1, 0.6, 24).translate(8.6, 0.4, 0),
      ]),
    [],
  );
  const tab = useDisposable(() => {
    const s = new Shape();
    s.moveTo(-3.15, 0);
    s.lineTo(3.15, 0);
    s.lineTo(3.15, 6.4);
    s.lineTo(2.2, 7.6);
    s.lineTo(-2.2, 7.6);
    s.lineTo(-3.15, 6.4);
    s.closePath();
    const hole = new Path();
    hole.absarc(0, 4.6, 0.85, 0, Math.PI * 2, true);
    s.holes.push(hole);
    const g = extrudeUp(s, 0.8, 0.08, { curveSegments: 16 });
    // Drawn flat in X/−Z: stand it up, facing X.
    g.translate(0, -0.4, 0);
    g.rotateX(Math.PI / 2);
    g.rotateY(Math.PI / 2);
    return g;
  }, []);

  const label = `${p.opens}°C NF`;
  const print = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#e8e2d2';
      fitText(ctx, label, w / 2, h * 0.36, w * 0.9, h * 0.34, { weight: 700, family: FONT_SANS });
      fitText(ctx, '10A 250V~', w / 2, h * 0.74, w * 0.9, h * 0.28, {
        weight: 600,
        family: FONT_SANS,
      });
    },
    label,
    { width: 384, height: 192, fonts: [`700 40px ${FONT_SANS}`] },
  );

  return (
    <group>
      <Explode offset={[0, -7, 0]}>
        <mesh geometry={cap}>
          <Material preset="aluminum" roughness={0.3} clip cutColor="#9ea1a5" />
        </mesh>
        <Anchor name="capa" position={[CAP_R, 2, 0]} />
      </Explode>
      <Explode offset={[0, -3, 0]}>
        <mesh ref={disc} geometry={domed} position={[0, DISC_Y, 0]}>
          <Material preset="brass" color="#c9a25c" roughness={0.3} clip cutColor="#7d5a26" />
        </mesh>
        <Anchor name="disco" position={[5.5, DISC_Y, 2]} />
      </Explode>
      <mesh geometry={flange} position={[0, CAP_H - 0.6, 0]}>
        <Material preset="aluminum" roughness={0.36} clip cutColor="#9ea1a5" />
      </mesh>
      <group ref={pin}>
        <mesh position={[0, 3, 0]}>
          <cylinderGeometry args={[1.05, 1.05, 6, 24]} />
          <Material preset="ceramicWhite" />
        </mesh>
        <Anchor name="pino" position={[1, 3, 0]} />
      </group>
      {/* Contact arm hinged at the left terminal; the fixed contact is above it. */}
      <group ref={arm} position={[-4.6, ARM_Y, 0]} rotation={[0, 0, 0]}>
        <mesh geometry={armGeometry} rotation={[Math.PI, 0, 0]}>
          <Material preset="brass" color="#d8a96a" roughness={0.25} />
        </mesh>
        <Anchor name="contato" position={[8.6, -0.7, 0]} />
      </group>
      <mesh position={[4, ARM_Y - 1.05, 0]}>
        <cylinderGeometry args={[1.1, 1.1, 0.7, 24]} />
        <Material preset="nickel" color="#e9e6dc" roughness={0.2} />
      </mesh>
      <mesh position={[5, ARM_Y - 1.55, 0]}>
        <boxGeometry args={[3.4, 0.4, 3]} />
        <Material preset="brass" />
      </mesh>
      <Explode offset={[0, 9, 0]}>
        <mesh geometry={body}>
          <Material preset="phenolic" color="#3a2a22" roughness={0.55} clip cutColor="#5d463a" />
        </mesh>
        <Decal
          map={print}
          width={9}
          height={4.5}
          position={[0, BODY_TOP + 0.03, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
        {[-5.6, 5.6].map((x) => (
          <mesh key={x} geometry={tab} position={[x, BODY_TOP - 0.2, 0]}>
            <Material preset="tin" />
          </mesh>
        ))}
      </Explode>
    </group>
  );
}
