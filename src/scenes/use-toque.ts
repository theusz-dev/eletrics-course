/**
 * Clicks on the points of a 3D scene (`Pickable` in
 * src/three/parts/_scene-kit.tsx), delivered to the widget around the viewer.
 */
import { useEffect, useRef, type RefObject } from 'react';

export const TOUCH_EVENT = 'kit3d:toque';

export function useToque(root: RefObject<HTMLElement | null>, onPick: (id: string) => void) {
  const latest = useRef(onPick);
  useEffect(() => {
    latest.current = onPick;
  });
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const listen = (e: Event) => latest.current(String((e as CustomEvent<string>).detail));
    el.addEventListener(TOUCH_EVENT, listen);
    return () => el.removeEventListener(TOUCH_EVENT, listen);
  }, [root]);
}
