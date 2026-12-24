/* eslint-disable react-hooks/immutability -- React Three Fiber mutates three.js objects every frame; this React Compiler rule does not apply here (the compiler is not used). */
/**
 * The circuit on the bench: modules with the real parts, terminal posts,
 * insulated wires laid on the table and the current moving along them.
 * Everything reads the same SimController as the schematic.
 */
import { RoundedBox } from '@react-three/drei';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import {
  createElement,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  Box3,
  CatmullRomCurve3,
  Color,
  InstancedMesh,
  Matrix4,
  Mesh,
  Object3D,
  Vector3,
  type Group,
} from 'three';
import type { ControlDoc, SimFrame } from '../../engine/contract';
import { MIN_FLOW, pinCurrentFrom } from '../../circuit/schematic/flow';
import { wireCurrents, type ElementView } from '../../circuit/schematic/model';
import { useSim, useSimState } from '../../circuit/ui/context';
import { fromFraction, isOn, primaryControl, toFraction } from '../../circuit/ui/control-utils';
import { useNextFrame } from '../core/pace';
import { Smoke } from '../fx/Smoke';
import { Material } from '../materials/Material';
import { FONT_SANS, fitText, useCanvasTexture } from '../materials/textures';
import { resolveProps } from '../registry';
import { tube } from '../shapes/geometry';
import { Wire, useDisposable } from '../shapes/Wire';
import type { PartModule, PartProps, Vec3 } from '../types';
import { benchContext } from './context';
import { benchLayout, nodeColors, POST_Y, WIRE_RADIUS, type BenchLayout } from './layout';
import type { BenchDevice } from './types';

const PLATE_H = 4;

export function BenchScene({
  devices,
  parts,
}: {
  devices: Map<string, BenchDevice>;
  parts: Map<string, PartModule>;
}) {
  const sim = useSim();
  const layout = useMemo(() => benchLayout(sim.model), [sim]);
  const colors = useMemo(() => nodeColors(sim.doc, sim.model), [sim]);
  const next = useNextFrame();
  useEffect(() => sim.onFrame(next), [sim, next]);

  return (
    <>
      {layout.posts.map((p) => (
        <Post key={`${p.x},${p.z}`} x={p.x} z={p.z} color={colors[p.node] ?? '#8a8f96'} />
      ))}
      {layout.wires.map((w) => (
        <Insulated key={w.id} points={w.points} color={colors[w.node] ?? '#8a8f96'} />
      ))}
      {layout.modules.map((m) => {
        const device = devices.get(m.view.el.type);
        return (
          device && (
            <Module
              key={m.view.el.id}
              module={m}
              device={device}
              parts={parts}
              colors={colors}
              beside={roomBeside(m, layout)}
            />
          )
        );
      })}
      <Current layout={layout} />
    </>
  );
}

/** Binding post: a turned knob on a brass stud, screwed to a small foot. */
function Post({ x, z, color }: { x: number; z: number; color: string }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 1.6, 0]}>
        <cylinderGeometry args={[5, 5.4, 3.2, 28]} />
        <Material preset="absBlack" />
      </mesh>
      <mesh position={[0, 6.4, 0]}>
        <cylinderGeometry args={[1.7, 1.7, 7.4, 18]} />
        <Material preset="brass" />
      </mesh>
      <mesh position={[0, 4, 0]}>
        <cylinderGeometry args={[3.1, 3.1, 0.9, 6]} />
        <Material preset="nickel" />
      </mesh>
      <mesh position={[0, 11.2, 0]}>
        <cylinderGeometry args={[3.7, 3.9, 5, 14]} />
        <Material preset="absBlack" color={color} />
      </mesh>
      <mesh position={[0, 13.9, 0]}>
        <cylinderGeometry args={[2.9, 3.7, 0.8, 14]} />
        <Material preset="absBlack" color={color} />
      </mesh>
    </group>
  );
}

function Insulated({ points, color }: { points: Vec3[]; color: string }) {
  const geometry = useDisposable(() => {
    const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)));
    return tube(curve, WIRE_RADIUS, { radial: 10, segments: Math.min(points.length * 2, 360) });
  }, [points]);
  return (
    <mesh geometry={geometry}>
      <Material preset="pvc" color={color} />
    </mesh>
  );
}

/** Beads of light on the wires: speed and direction follow the live current. */
function Current({ layout }: { layout: BenchLayout }) {
  const sim = useSim();
  const view = useSimState((s) => s.view);
  const playing = useSimState((s) => s.playing);
  const mesh = useRef<InstancedMesh>(null);
  const scale = useRef(MIN_FLOW);
  const SPACING = 9;

  const beads = useMemo(() => {
    const segments: { index: number; table: Vector3[]; length: number; count: number }[] = [];
    for (const w of layout.wires) {
      const curve = new CatmullRomCurve3(w.points.map((p) => new Vector3(...p)));
      for (const s of w.segments) {
        const length = (s.to - s.from) * w.length;
        const steps = Math.max(2, Math.ceil(length / 2));
        const table = Array.from({ length: steps + 1 }, (_, i) =>
          curve.getPointAt(Math.min(1, s.from + ((s.to - s.from) * i) / steps)),
        );
        segments.push({
          index: s.index,
          table,
          length,
          count: Math.max(1, Math.round(length / SPACING)),
        });
      }
    }
    return { segments, total: segments.reduce((n, s) => n + s.count, 0) };
  }, [layout]);

  const state = useMemo(
    () => ({
      current: new Float64Array(sim.model.segments.length),
      phase: new Float64Array(beads.segments.length),
      dummy: new Object3D(),
      seen: null as SimFrame | null,
    }),
    [sim, beads],
  );

  const next = useNextFrame();
  useFrame((_, delta) => {
    const m = mesh.current;
    const frame = sim.store.getState().frame;
    if (!m) return;
    if (frame && frame !== state.seen) {
      state.seen = frame;
      wireCurrents(sim.model, pinCurrentFrom(frame), state.current);
      let top = 0;
      for (const i of state.current) top = Math.max(top, Math.abs(i));
      scale.current = Math.max(top, scale.current * 0.99, MIN_FLOW);
    }
    const threshold = Math.max(scale.current * 1e-3, MIN_FLOW);
    const dt = Math.min(delta, 0.05);
    let moving = false;
    let n = 0;
    beads.segments.forEach((s, k) => {
      const i = state.current[s.index]!;
      const on = view.current && Math.abs(i) > threshold;
      if (on && playing) {
        const speed = (i / scale.current) * 48 * (view.electrons ? -1 : 1);
        state.phase[k] = (state.phase[k]! + (speed * dt) / s.length + 1) % 1;
        moving = true;
      }
      for (let j = 0; j < s.count; j++) {
        const f = ((state.phase[k]! + j / s.count) % 1) * (s.table.length - 1);
        const a = Math.floor(f);
        state.dummy.position.lerpVectors(s.table[a]!, s.table[a + 1] ?? s.table[a]!, f - a);
        state.dummy.scale.setScalar(on ? 1 : 0);
        state.dummy.updateMatrix();
        m.setMatrixAt(n++, state.dummy.matrix);
      }
    });
    m.instanceMatrix.needsUpdate = true;
    if (moving && sim.isVisible) next();
  });

  const color = useMemo(
    () => new Color(view.electrons ? '#4aa8ff' : '#ffc02e').multiplyScalar(2.2),
    [view.electrons],
  );
  return (
    <instancedMesh
      key={beads.total}
      ref={mesh}
      args={[undefined, undefined, beads.total]}
      frustumCulled={false}
      userData={{ noShadow: true, noBounds: true }}
    >
      <sphereGeometry args={[2.1, 14, 12]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </instancedMesh>
  );
}

/** Free table to the right of a module's centre, up to the next module (mm). */
const roomBeside = (m: BenchLayout['modules'][number], { modules }: BenchLayout) =>
  Math.min(
    Infinity,
    ...modules
      .filter((o) => o.x - m.x > 4 && Math.abs(o.z - m.z) < 34)
      .map((o) => o.x - m.x - (o.span ? 24 : 34)),
  );

/** One component: its plate, the part, the links to the posts and its label. */
function Module({
  module: m,
  device,
  parts,
  colors,
  beside,
}: {
  module: BenchLayout['modules'][number];
  device: BenchDevice;
  parts: Map<string, PartModule>;
  colors: string[];
  /** Free table on the right, for the label. */
  beside: number;
}) {
  const sim = useSim();
  const id = m.view.el.id;
  const params = useSimState((s) => s.params[id]!);
  // The part is described by plain values: it only redraws when they change.
  const live = useSimState((s) => {
    const c = benchContext(id, s.params[id]!, s.frame);
    return JSON.stringify({
      part: device.part(c),
      props: device.props?.(c) ?? {},
      light: device.light?.(c) ?? null,
      failed: (device.failure ?? []).some((name) => c.flag(name)),
    });
  });
  const { part, props, light, failed } = useMemo(
    () =>
      JSON.parse(live) as {
        part: string;
        props: PartProps;
        light: ReturnType<NonNullable<BenchDevice['light']>>;
        failed: boolean;
      },
    [live],
  );
  const kit = parts.get(part);
  const [w, h, d] = device.size;

  const turned = m.view.two && Math.abs(Math.sin(m.angle)) > 0.5;
  // Plate in table axes: along the terminals of a two-terminal part, inside the pins otherwise.
  const plate = useMemo((): [number, number] => {
    if (m.span) {
      // Just around the part: long gaps are bridged by wire, not by plate.
      const along = Math.max(20, Math.min(m.span - 15, (turned && !device.axial ? d : w) + 12));
      const across = Math.max(20, (device.axial || !turned ? d : w) + 5);
      return turned ? [across, along] : [along, across];
    }
    const px = m.pins.map((p) => Math.abs(p.x));
    const pz = m.pins.map((p) => Math.abs(p.z));
    return [
      Math.max(20, Math.min(w + 6, 2 * Math.max(...px) - 14)),
      Math.max(20, Math.min(d + 6, 2 * Math.max(...pz) - 14 || d + 6)),
    ];
  }, [m, device, turned, w, d]);

  const value = m.view.symbol.value?.(params);
  const interaction = useInteraction(m.view);
  // A long gap between the posts leaves room; a short one shrinks the part.
  const room = m.span ? Math.max(18, m.span - 13) : w;
  const size: Vec3 =
    device.axial || !turned ? [Math.min(w, room), h, d] : [w, h, Math.min(d, room)];

  return (
    <group position={[m.x, 0, m.z]} {...interaction}>
      <RoundedBox
        args={[plate[0], PLATE_H, plate[1]]}
        radius={1.2}
        smoothness={3}
        position={[0, PLATE_H / 2, 0]}
      >
        <Material preset="absBeige" color="#8f8b82" />
      </RoundedBox>
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh
            key={`${sx}${sz}`}
            position={[sx * (plate[0] / 2 - 3), PLATE_H + 0.25, sz * (plate[1] / 2 - 3)]}
          >
            <cylinderGeometry args={[1.3, 1.5, 0.6, 16]} />
            <Material preset="nickel" />
          </mesh>
        )),
      )}
      {m.pins.map((p) => (
        <Link key={p.name} from={[p.x, p.z]} plate={plate} color={colors[pinNode(m, p.name)]} />
      ))}
      {kit && (
        <Fit
          key={part}
          size={size}
          angle={device.axial ? m.angle : m.span ? 0 : m.angle}
          turn={device.turn}
          sink={device.sink ?? 0}
        >
          {createElement(kit.default, resolveProps(kit.meta, props))}
        </Fit>
      )}
      {light && (
        <pointLight
          position={[0, light.y, 0]}
          color={light.color}
          intensity={light.brightness * 5200}
          distance={260}
          decay={2}
        />
      )}
      <SmokePuff active={failed} y={PLATE_H + h * 0.5} />
      <Tape
        text={m.view.el.label ?? id}
        value={value}
        // Beside a part turned towards the student; in front of the others.
        side={turned ? 'side' : 'front'}
        at={
          turned
            ? [plate[0] / 2 + 4, 0]
            : [0, Math.max(plate[1] / 2, ...m.pins.map((p) => p.z + 3)) + 5]
        }
        room={turned ? beside - plate[0] / 2 - 4 : Infinity}
      />
      {sim.model.elements.length > 0 && <Hover id={id} plate={plate} />}
    </group>
  );
}

const pinNode = (m: BenchLayout['modules'][number], pin: string) =>
  m.view.pins.find((p) => p.name === pin)?.node ?? -1;

/** Wire from a post to the nearest edge of the plate: bare when short, insulated when long. */
function Link({
  from: [x, z],
  plate,
  color = '#8a8f96',
}: {
  from: [number, number];
  plate: [number, number];
  color?: string;
}) {
  const tx = Math.max(-plate[0] / 2 + 4, Math.min(plate[0] / 2 - 4, x));
  const tz = Math.max(-plate[1] / 2 + 4, Math.min(plate[1] / 2 - 4, z));
  const gap = Math.hypot(tx - x, tz - z);
  const along = (f: number, y: number): Vec3 => [x + (tx - x) * f, y, z + (tz - z) * f];
  const long = gap > 16;
  return (
    <>
      <Wire
        points={[along(0, POST_Y), along(0.55, POST_Y), along(1, PLATE_H + 0.4)]}
        radius={0.7}
        bend={2}
      />
      {long && (
        <Wire
          points={[along(3 / gap, POST_Y), along(0.55, POST_Y), along(1 - 5 / gap, PLATE_H + 1.4)]}
          radius={WIRE_RADIUS}
          bend={4}
          material={{ preset: 'pvc', color }}
        />
      )}
    </>
  );
}

/** Scales the part to its box, centres it and stands it on the plate. */
function Fit({
  size,
  angle,
  turn = [0, 0, 0],
  sink,
  children,
}: {
  size: Vec3;
  angle: number;
  turn?: Vec3;
  sink: number;
  children: ReactNode;
}) {
  const outer = useRef<Group>(null);
  const inner = useRef<Group>(null);
  const [w, h, d] = size;
  useLayoutEffect(() => {
    if (!outer.current || !inner.current) return;
    const box = boundsIn(outer.current, inner.current);
    if (box.isEmpty()) return;
    const s = box.getSize(new Vector3());
    const k = Math.min(w / s.x, h / (s.y * (1 - sink)), d / s.z);
    const c = box.getCenter(new Vector3());
    outer.current.scale.setScalar(k);
    const offset = new Vector3(-c.x, 0, -c.z).multiplyScalar(k).applyEuler(outer.current.rotation);
    outer.current.position.set(offset.x, PLATE_H - (box.min.y + s.y * sink) * k, offset.z);
    // Measured once per part: moving pieces must not make it breathe.
  }, [w, h, d, sink]);
  return (
    <group ref={outer} rotation={[0, angle, 0]}>
      <group ref={inner} rotation={turn}>
        {children}
      </group>
    </group>
  );
}

/** Bounding box of the visible meshes of `root`, in the axes of `frame`. */
function boundsIn(frame: Object3D, root: Object3D): Box3 {
  frame.updateWorldMatrix(true, true);
  const toFrame = new Matrix4().copy(frame.matrixWorld).invert();
  const total = new Box3();
  const one = new Box3();
  const m = new Matrix4();
  root.traverseVisible((o) => {
    if (!(o instanceof Mesh) || o.userData.noBounds) return;
    if (o instanceof InstancedMesh) {
      if (!o.count) return;
      o.computeBoundingBox();
      one.copy(o.boundingBox!);
    } else {
      o.geometry.computeBoundingBox();
      one.copy(o.geometry.boundingBox!);
    }
    if (!one.isEmpty()) total.union(one.applyMatrix4(m.multiplyMatrices(toFrame, o.matrixWorld)));
  });
  return total;
}

const PX = 14;
const LINE = 8.6;

/** Label maker tape stuck on the table: name of the component and, below it, its value. */
function Tape({
  text,
  value,
  at: [x, z],
  side,
  room,
}: {
  text: string;
  value?: string;
  /** Edge of the tape nearest to the part (table axes, from the module's centre). */
  at: [number, number];
  side: 'side' | 'front';
  /** Longest tape that fits; the text shrinks to it. */
  room: number;
}) {
  const shown = value && value !== text && !text.includes(value) ? value : undefined;
  const short = !!shown && text.length + shown.length <= 8;
  const lines = !shown ? [text] : short ? [`${text}  ${shown}`] : [text, shown];
  const h = lines.length * LINE + 2;
  const w = Math.max(12, Math.min(room, Math.max(...lines.map((l) => l.length)) * 4.5 + 5));
  const map = useCanvasTexture(
    (ctx, W, H) => {
      ctx.fillStyle = '#f1eee4';
      ctx.fillRect(0, 0, W, H);
      lines.forEach((line, i) => {
        ctx.fillStyle = i ? '#33363d' : '#0f1012';
        fitText(ctx, line, W / 2, PX + LINE * PX * (i + 0.5), W - PX * 2, LINE * PX * 0.86, {
          weight: i ? 600 : 750,
          family: FONT_SANS,
        });
      });
    },
    `${lines.join('|')}:${Math.round(w)}`,
    { width: Math.round(w * PX), height: Math.round(h * PX), fonts: ['700 40px "Inter Variable"'] },
  );
  const position: Vec3 = [x ? x + w / 2 : 0, 0.35, side === 'side' ? z : z + h / 2];
  const tilt = ((text.charCodeAt(text.length - 1) % 5) - 2) * 0.012;
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, tilt]}>
      <boxGeometry args={[w, h, 0.25]} />
      <meshStandardMaterial map={map} roughness={0.6} envMapIntensity={0.7} />
    </mesh>
  );
}

const PUFF_MS = 2600;

function SmokePuff({ active, y }: { active: boolean; y: number }) {
  const [was, setWas] = useState(active);
  const [on, setOn] = useState(false);
  const [ever, setEver] = useState(false);
  if (active !== was) {
    setWas(active);
    setOn(active);
    if (active) setEver(true);
  }
  useEffect(() => {
    if (!on) return;
    const timer = setTimeout(() => setOn(false), PUFF_MS);
    return () => clearTimeout(timer);
  }, [on]);
  if (!ever) return null;
  return <Smoke position={[0, y, 0]} intensity={on ? 1.6 : 0} radius={5} height={70} />;
}

/** Soft ring around the module whose values are open. */
function Hover({ id, plate }: { id: string; plate: [number, number] }) {
  const focused = useSimState((s) => s.focus === id);
  if (!focused) return null;
  return (
    <mesh position={[0, 0.5, 0]} userData={{ noShadow: true }}>
      <boxGeometry args={[plate[0] + 4, 0.6, plate[1] + 4]} />
      <meshBasicMaterial color="#2f7bff" toneMapped={false} />
    </mesh>
  );
}

const DRAG_PX = 200;

/**
 * Hands on the component: a tap works the switch, holding works the button,
 * dragging sideways turns the knob; any of them opens the values.
 */
function useInteraction(view: ElementView) {
  const sim = useSim();
  const controls = useThree((s) => s.controls) as { enabled: boolean } | null;
  const element = useThree((s) => s.gl.domElement);
  const release = useRef<(() => void) | null>(null);
  useEffect(() => () => release.current?.(), []);
  const id = view.el.id;
  const control: ControlDoc | undefined = primaryControl(view.controls);

  return useMemo(() => {
    const paramOf = () => sim.store.getState().params[id]?.[control?.param ?? ''];
    return {
      onPointerOver: (e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        if (e.pointerType === 'mouse') sim.setFocus(id);
        element.style.cursor =
          control?.kind === 'slider' ? 'ew-resize' : control ? 'pointer' : 'default';
      },
      onPointerOut: () => {
        element.style.cursor = '';
        if (!release.current && sim.store.getState().focus === id) sim.setFocus(null);
      },
      onClick: (e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (e.delta > 6) return;
        sim.setFocus(id);
        if (control?.kind === 'toggle') sim.setParam(id, control.param, !isOn(paramOf()));
      },
      onPointerDown: (e: ThreeEvent<PointerEvent>) => {
        if (!control || (control.kind !== 'momentary' && control.kind !== 'slider')) return;
        e.stopPropagation();
        const start = e.nativeEvent.clientX;
        const from = Number(paramOf()) || 0;
        if (controls) controls.enabled = false;
        if (control.kind === 'momentary') sim.setParam(id, control.param, true);
        const move = (ev: PointerEvent) => {
          if (control.kind !== 'slider') return;
          const f = toFraction(control, from) + (ev.clientX - start) / DRAG_PX;
          sim.setParam(id, control.param, fromFraction(control, f));
        };
        const end = () => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', end);
          window.removeEventListener('pointercancel', end);
          if (controls) controls.enabled = true;
          if (control.kind === 'momentary') sim.setParam(id, control.param, false);
          release.current = null;
        };
        release.current = end;
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', end);
        window.addEventListener('pointercancel', end);
      },
    };
  }, [sim, id, control, controls, element]);
}
