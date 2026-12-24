/* eslint-disable react-hooks/immutability -- React Three Fiber mutates three.js objects; these React Compiler rules do not apply here (the compiler is not used). */
/**
 * The key light of the bench: a lamp up and to the left, like a workshop
 * luminaire, casting a real shadow of the part on the table and on itself.
 * The shadow camera is fitted to the content.
 */
import { useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useRef, type RefObject } from 'react';
import { Mesh, PCFShadowMap, type DirectionalLight, type Group, type Material } from 'three';
import type { Bounds } from './Stage';

/** Direction from the content to the lamp. */
const DIRECTION = [-1.1, 2.1, 0.9] as const;
/** How often the content is checked for new meshes (s). */
const SCAN_SECONDS = 0.5;

const seeThrough = (m: Material & { transmission?: number }) =>
  !m.visible || (m.transmission ?? 0) > 0.2 || (m.transparent && m.opacity < 0.75);

/** Solid meshes cast and receive; glass, halos and labels in the air do not. */
function markShadows(root: Group) {
  root.traverse((object) => {
    if (!(object instanceof Mesh) || object.userData.noShadow) return;
    const materials: Material[] = Array.isArray(object.material)
      ? object.material
      : [object.material];
    const solid = !materials.every(seeThrough);
    object.castShadow = solid;
    object.receiveShadow = solid;
  });
}

export function KeyLight({
  content,
  bounds,
  shadowSize,
}: {
  content: RefObject<Group | null>;
  bounds: Bounds | null;
  shadowSize: number;
}) {
  const light = useRef<DirectionalLight>(null);
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const nextScan = useRef(0);
  // On from the first frame: turning shadows on later would prepare every shader twice.
  const on = shadowSize > 0;

  useLayoutEffect(() => {
    gl.shadowMap.enabled = shadowSize > 0;
    gl.shadowMap.type = PCFShadowMap;
  }, [gl, shadowSize]);

  const r = bounds?.radius ?? 10;
  const [cx, cy, cz] = bounds ? [bounds.center.x, bounds.center.y, bounds.center.z] : [0, 0, 0];

  useLayoutEffect(() => {
    const l = light.current;
    if (!l) return;
    l.position.set(cx + DIRECTION[0] * r * 2, cy + DIRECTION[1] * r * 2, cz + DIRECTION[2] * r * 2);
    l.target.position.set(cx, cy, cz);
    l.target.updateMatrixWorld();
    const camera = l.shadow.camera;
    // Room for the exploded view and for the shadow on the table.
    const half = r * 1.9;
    camera.left = camera.bottom = -half;
    camera.right = camera.top = half;
    camera.near = r * 0.5;
    camera.far = r * 9;
    camera.updateProjectionMatrix();
    l.shadow.normalBias = r * 0.004;
    l.shadow.bias = -0.0006;
    nextScan.current = 0;
    invalidate();
    // A new shadow size mounts a new light.
  }, [r, cx, cy, cz, shadowSize, invalidate]);

  useFrame(({ clock }) => {
    if (!on || !content.current || clock.elapsedTime < nextScan.current) return;
    nextScan.current = clock.elapsedTime + SCAN_SECONDS;
    markShadows(content.current);
  });

  return (
    <directionalLight
      key={shadowSize}
      ref={light}
      color="#fff3e2"
      intensity={4.6}
      castShadow={on}
      shadow-mapSize={[shadowSize || 512, shadowSize || 512]}
      shadow-radius={3}
    />
  );
}
