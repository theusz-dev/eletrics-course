/**
 * The canvas of the 3D bench inside a simulation: loads the parts the circuit
 * needs, frames the bench, and shares the quality, start queue, keyboard and
 * touch rules of the part viewer.
 */
import { Canvas } from '@react-three/fiber';
import {
  Suspense,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { Inspector } from '../../circuit/ui/Inspector';
import { SimContext, useSim } from '../../circuit/ui/context';
import {
  FrameRateMonitor,
  KeyboardOrbit,
  ReadySignal,
  ViewerErrorBoundary,
  Warmup,
} from '../core/helpers';
import { Pacer } from '../core/pace';
import {
  canvasSettings,
  guessQuality,
  QUALITY,
  useQuality,
  type QualityLevel,
} from '../core/quality';
import { Stage } from '../core/Stage';
import { useStartTurn } from '../core/startQueue';
import { useInView } from '../core/useInView';
import { hasWebGL, isSoftwareRenderer } from '../core/webgl';
import '../core/viewer.css';
import { SimpleGlass } from '../materials/Material';
import { loadPart } from '../registry';
import type { PartModule, Vec3 } from '../types';
import { BenchScene } from './BenchScene';
import './bench.css';
import { loadBenchDevices } from './catalog';
import { benchContext } from './context';
import type { BenchDevice } from './types';

interface Kit {
  devices: Map<string, BenchDevice>;
  parts: Map<string, PartModule>;
}

const never = () => () => undefined;
const WIDE_VIEW: Vec3 = [0.1, 0.85, 1];
const NARROW_VIEW: Vec3 = [0.05, 1.35, 1];
const NARROW = '(max-width: 40rem)';
const watchNarrow = (notify: () => void) => {
  const query = matchMedia(NARROW);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
};
const isNarrow = () => matchMedia(NARROW).matches;
const isCoarse = () => matchMedia('(pointer: coarse)').matches;

export default function BenchView({ height }: { height: number }) {
  const sim = useSim();
  const root = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const nothing = useRef(null);
  const descriptionId = useId();
  const inView = useInView(root);
  const webgl = useSyncExternalStore(never, hasWebGL, () => true);
  const coarse = useSyncExternalStore(never, isCoarse, () => false);
  const narrow = useSyncExternalStore(watchNarrow, isNarrow, () => false);
  const [kit, setKit] = useState<Kit | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [orbit, setOrbit] = useState(false);
  const [fit, setFit] = useState(0);
  const initQuality = useQuality((s) => s.init);
  const level = useQuality((s) => s.level);
  const fixed = useQuality((s) => s.fixed);
  const quality = QUALITY[level];
  const canvas = canvasSettings(level);
  const [ceiling] = useState<QualityLevel>(guessQuality);

  useEffect(() => initQuality(), [initQuality]);

  useEffect(() => {
    let alive = true;
    const elements = sim.doc.elements;
    const load = async () => {
      const devices = await loadBenchDevices(elements.map((el) => el.type));
      const ids = new Set<string>();
      const { params } = sim.store.getState();
      for (const el of elements) {
        const device = devices.get(el.type);
        if (device) ids.add(device.part(benchContext(el.id, params[el.id]!, null)));
      }
      const parts = await Promise.all(
        [...ids].map(async (id) => [id, await loadPart(id)] as const),
      );
      return { devices, parts: new Map(parts) };
    };
    load()
      .then((k) => alive && setKit(k))
      .catch((error: unknown) => {
        console.warn('[bancada]', error);
        if (alive) setStatus('error');
      });
    return () => {
      alive = false;
    };
  }, [sim]);

  const [turn, turnDone] = useStartTurn(webgl && inView && !!kit && status !== 'error');
  const handleReady = useCallback(() => {
    setStatus('ready');
    turnDone();
  }, [turnDone]);
  const reframe = useCallback(() => setFit((n) => n + 1), []);
  const show = webgl && inView && kit && status !== 'error' && turn;

  const fullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void root.current?.requestFullscreen?.().catch(() => undefined);
  };

  return (
    <div
      ref={root}
      className="m3d bench"
      data-bench={sim.doc.id}
      data-status={webgl ? status : 'unsupported'}
      data-quality={level}
      style={{ ['--m3d-height' as string]: `${narrow ? Math.min(height, 320) : height}px` }}
    >
      <div
        ref={viewport}
        className="m3d__viewport"
        role="application"
        aria-roledescription="bancada 3D"
        aria-label={`Bancada 3D: ${sim.doc.title}`}
        aria-describedby={descriptionId}
        tabIndex={0}
        data-touch={coarse ? (orbit ? 'ativo' : 'inativo') : undefined}
      >
        {show && (
          <ViewerErrorBoundary fallback={null} onError={() => setStatus('error')}>
            <Canvas
              key={quality.postprocessing ? 'composer' : 'direct'}
              className="m3d__canvas"
              frameloop="demand"
              dpr={canvas.dpr}
              camera={{ fov: 30, near: 1, far: 5000, position: [40, 300, 300] }}
              gl={{
                antialias: canvas.antialias,
                alpha: false,
                powerPreference: 'high-performance',
                stencil: false,
              }}
              onPointerMissed={() => sim.setFocus(null)}
              onCreated={({ gl }) => {
                if (isSoftwareRenderer(gl.getContext()) && !fixed)
                  useQuality.setState({ level: 'baixa' });
              }}
            >
              <SimContext.Provider value={sim}>
                <Pacer />
                <Suspense fallback={null}>
                  <Stage
                    // A narrow screen is limited by the width: nothing to crop, and
                    // a higher camera uses the height that is left.
                    view={narrow ? NARROW_VIEW : WIDE_VIEW}
                    margin={narrow ? 0.98 : 0.86}
                    fitKey={`${sim.doc.id}:${fit}`}
                    interactive={!coarse || orbit}
                  >
                    <SimpleGlass.Provider value>
                      <BenchScene devices={kit.devices} parts={kit.parts} />
                    </SimpleGlass.Provider>
                  </Stage>
                  <Warmup passes={quality.postprocessing} />
                  <ReadySignal onReady={handleReady} />
                </Suspense>
              </SimContext.Provider>
              <KeyboardOrbit element={viewport} onReset={reframe} />
              {!fixed && <FrameRateMonitor ceiling={ceiling} />}
            </Canvas>
          </ViewerErrorBoundary>
        )}
        {(!webgl || status === 'error') && (
          <p className="m3d__message" role="status">
            Não foi possível mostrar a bancada 3D neste navegador. A simulação continua no esquema.
          </p>
        )}
        {webgl && status === 'loading' && (
          <p className="m3d__loading" role="status">
            <span className="m3d__spinner" aria-hidden="true" />
            Montando a bancada…
          </p>
        )}
        <Inspector svgRef={nothing} wrapRef={nothing} />
      </div>
      <p id={descriptionId} className="m3d__sr">
        {sim.doc.description} Use as setas do teclado para girar a bancada; os controles logo abaixo
        acionam os componentes.
      </p>
      <div className="m3d__toolbar" role="toolbar" aria-label="Controles da bancada 3D">
        <span className="bench__hint">
          {coarse
            ? 'Toque nas peças para acionar e ver os valores.'
            : 'Clique nas chaves, segure os botões, arraste os botões giratórios.'}
        </span>
        <span className="m3d__spacer" />
        {coarse && (
          <button
            type="button"
            className="m3d__btn"
            aria-pressed={orbit}
            onClick={() => setOrbit((v) => !v)}
          >
            Girar com o dedo
          </button>
        )}
        <button type="button" className="m3d__btn" onClick={reframe}>
          Centralizar
        </button>
        <button type="button" className="m3d__btn" onClick={fullscreen}>
          Tela cheia
        </button>
      </div>
    </div>
  );
}
