/**
 * The soft contact shadow under the content. drei draws the whole content
 * again and blurs it on every frame, which doubles the cost of an animated
 * scene; `refresh` limits that to once every so many seconds on weak devices.
 */
import { ContactShadows } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, useState, type ComponentProps } from 'react';

type Props = Omit<ComponentProps<typeof ContactShadows>, 'frames'> & {
  /** Seconds between updates; 0 updates on every frame. */
  refresh: number;
};

export function SoftShadow({ refresh, ...props }: Props) {
  const invalidate = useThree((s) => s.invalidate);
  // drei counts its frames per React render: each render allows one update.
  const [, update] = useState(0);
  const timer = useRef<number | null>(null);
  const settling = useRef(false);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [refresh],
  );

  useFrame(() => {
    if (refresh === 0 || timer.current !== null) return;
    if (settling.current) {
      // This frame only drew the last update: with nothing else moving, rest.
      settling.current = false;
      return;
    }
    timer.current = window.setTimeout(() => {
      timer.current = null;
      settling.current = true;
      update((n) => n + 1);
      invalidate();
    }, refresh * 1000);
  });

  return <ContactShadows {...props} frames={refresh === 0 ? Infinity : 1} />;
}
