/**
 * "Ouvir": plays what the circuit's loudspeaker would sound like. The sound is
 * computed from the circuit (in a worker, a couple of seconds) and looped; it
 * is computed again when the student changes a control.
 */
import { useEffect, useRef, useState } from 'react';
import { formatSI } from '../format';
import { useSim, useSimState } from '../ui/context';
import { LISTEN_RATE, type Listening } from './render';
import type { ListenReply, ListenRequest } from './worker';
import './listen.css';

/** Sound pressure that reaches full scale (Pa): a sine of about 99 dB SPL. */
const FULL_SCALE = 2.5;

interface Player {
  ctx: AudioContext;
  gain: GainNode;
  worker: Worker;
  source?: AudioBufferSourceNode;
  request: number;
}

export default function ListenPanel() {
  const sim = useSim();
  const params = useSimState((s) => s.params);
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [result, setResult] = useState<Listening | null>(null);
  const [error, setError] = useState(false);
  const player = useRef<Player | null>(null);

  // The audio context and the worker live while the sound is on.
  useEffect(() => {
    if (!on) return;
    const ctx = new AudioContext();
    const gain = ctx.createGain();
    gain.connect(ctx.destination);
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    player.current = { ctx, gain, worker, request: 0 };
    void ctx.resume();
    const hidden = () => document.visibilityState === 'hidden' && setOn(false);
    document.addEventListener('visibilitychange', hidden);
    const offVisible = sim.onVisibility(() => !sim.isVisible && setOn(false));
    return () => {
      document.removeEventListener('visibilitychange', hidden);
      offVisible();
      worker.terminate();
      void ctx.close();
      player.current = null;
      setBusy(false);
    };
  }, [on, sim]);

  useEffect(() => {
    if (player.current) player.current.gain.gain.value = volume;
  }, [volume, on]);

  // Compute and play again after every change (with a pause for slider drags).
  useEffect(() => {
    const p = player.current;
    if (!on || !p) return;
    const id = ++p.request;
    const timer = setTimeout(() => {
      setBusy(true);
      setError(false);
      p.worker.onmessage = ({ data }: MessageEvent<ListenReply>) => {
        if (data.id !== p.request) return;
        setBusy(false);
        if ('error' in data) {
          console.error(data.error);
          setError(true);
          return;
        }
        const { pressure } = data.result;
        const buffer = p.ctx.createBuffer(1, pressure.length, LISTEN_RATE);
        const out = buffer.getChannelData(0);
        for (let k = 0; k < out.length; k++)
          out[k] = Math.max(-1, Math.min(1, pressure[k]! / FULL_SCALE));
        const source = p.ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(p.gain);
        p.source?.stop();
        source.start();
        p.source = source;
        setResult(data.result);
      };
      p.worker.postMessage({ id, doc: sim.doc, params } satisfies ListenRequest);
    }, 250);
    return () => clearTimeout(timer);
  }, [on, params, sim]);

  return (
    <section className="sim-listen" aria-label="Ouvir o alto-falante">
      <div className="sim-listen__bar">
        <button type="button" className="sim-btn" aria-pressed={on} onClick={() => setOn(!on)}>
          {on ? 'Parar o som' : 'Ouvir o alto-falante'}
        </button>
        <label className="sim-listen__volume">
          <span>Volume</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            aria-valuetext={`${Math.round(volume * 100)} por cento`}
            onChange={(e) => setVolume(Number(e.target.value))}
          />
        </label>
        <p className="sim-listen__state" role="status">
          {on && busy ? 'Calculando o som…' : on && result ? 'Tocando' : ''}
          {error && 'Não foi possível calcular o som com estes valores.'}
        </p>
      </div>
      {result && (
        <dl className="sim-listen__values">
          <div>
            <dt>Potência no alto-falante</dt>
            <dd className="num">{formatSI(result.speakerWatts, 'W', { digits: 2 })}</dd>
          </div>
          {result.supplyWatts > 0.001 && (
            <div>
              <dt>Potência tirada da fonte</dt>
              <dd className="num">{formatSI(result.supplyWatts, 'W', { digits: 2 })}</dd>
            </div>
          )}
          {result.distortion !== undefined && (
            <div>
              <dt>Distorção harmônica</dt>
              <dd className="num">{formatSI(result.distortion * 100, '%')}</dd>
            </div>
          )}
          {result.frequency !== undefined && (
            <div>
              <dt>Frequência</dt>
              <dd className="num">{formatSI(Math.round(result.frequency), 'Hz')}</dd>
            </div>
          )}
          <div>
            <dt>Nível a 1 m</dt>
            <dd className="num">{formatSI(Math.round(result.spl), 'dB')}</dd>
          </div>
        </dl>
      )}
      <p className="sim-listen__note">
        Comece com o volume do aparelho baixo, principalmente com fones.
      </p>
    </section>
  );
}
