/**
 * The running washing machine of lessons 18.6 and 18.7: the 3D model, the
 * step it is in, and a table with what the board switches on and what its
 * sensors tell it. One minute of the machine takes one second here.
 */
import { useEffect, useState } from 'react';
import Viewer from '../../three/core/Viewer';
import { formatNumber } from '../m00/formato';
import {
  initialWasher,
  PHASE_NAMES,
  signals,
  SPIN_SPEED,
  startWasher,
  stepWasher,
  TUB,
  type Washer,
  type WasherFault,
} from './etapas-lavadora';

const TICK = 0.1;

const HIGHLIGHT = {
  parada: 'nenhuma',
  enchendo: 'valvula',
  lavando: 'motor',
  drenando: 'bomba',
  centrifugando: 'trava',
  fim: 'nenhuma',
  erro: 'nenhuma',
} as const;

const step = (n: number, size: number) => Math.round(n / size) * size;

function message(m: Washer): { tone: 'ok' | 'warn' | 'danger' | ''; text: string } {
  if (m.tripped)
    return { tone: 'danger', text: 'O DR do quadro desarmou. A máquina ficou sem energia.' };
  switch (m.phase) {
    case 'parada':
      return {
        tone: '',
        text: 'Aperte "Iniciar o ciclo". Um minuto da máquina passa em um segundo.',
      };
    case 'enchendo':
      return { tone: '', text: 'A placa abre a válvula e espera o pressostato dizer "cheio".' };
    case 'lavando':
      return { tone: '', text: 'O motor vai e volta, e a placa conta o tempo.' };
    case 'drenando':
      return { tone: '', text: 'A placa liga a bomba e espera o pressostato dizer "vazio".' };
    case 'centrifugando':
      return {
        tone: '',
        text: 'A placa trava a tampa, confere a trava e só então acelera o cesto.',
      };
    case 'fim':
      return { tone: 'ok', text: `Ciclo completo em ${formatNumber(m.t, 0)} minutos.` };
    case 'erro':
      return {
        tone: 'warn',
        text: `A placa desistiu: a etapa "${PHASE_NAMES[m.failed ?? 'parada']}" não terminou no tempo esperado.`,
      };
  }
}

export default function Lavadora({ fault = 'nenhum' }: { fault?: WasherFault }) {
  const [m, setM] = useState(initialWasher);
  const over = m.tripped || m.phase === 'fim' || m.phase === 'erro';
  const running = !over && m.phase !== 'parada';

  useEffect(() => {
    if (!running) return;
    // Follow the wall clock, not the number of callbacks: a busy page (3D, a slow
    // phone or CI runner) delays the interval, and the cycle would run slower.
    let last = performance.now();
    let pending = 0;
    const timer = setInterval(() => {
      const now = performance.now();
      pending += (now - last) / 1000;
      last = now;
      const steps = Math.min(50, Math.floor(pending / TICK + 1e-6));
      pending = Math.min(pending - steps * TICK, TICK);
      if (!steps) return;
      setM((m0) => {
        let m1 = m0;
        for (let i = 0; i < steps; i++) m1 = stepWasher(m1, TICK, fault);
        return m1;
      });
    }, TICK * 1000);
    return () => clearInterval(timer);
  }, [running, fault]);

  const s = signals(m, fault);
  const status = message(m);
  const active = running || m.phase === 'erro';
  const rows: [string, string, boolean][] = [
    ['Válvula de entrada', s.valve ? 'ligada' : 'desligada', s.valve],
    [
      'Motor',
      s.motor === 'vaivem'
        ? 'vai e volta'
        : s.motor === 'centrifuga'
          ? 'centrifugando'
          : 'desligado',
      s.motor !== 'parado',
    ],
    ['Bomba de drenagem', s.pump ? 'ligada' : 'desligada', s.pump],
    ['Trava da tampa', s.lock ? 'ligada' : 'desligada', s.lock],
    ['Pressostato diz', s.full ? 'cheio' : s.empty ? 'vazio' : 'no meio', false],
    ['Trava responde', s.locked ? 'travada' : 'destravada', false],
  ];

  return (
    <div className="lavadora" data-fase={m.tripped ? 'dr' : m.phase}>
      <Viewer
        part="washing-machine"
        cutaway
        height={400}
        controls={false}
        label="Máquina de lavar em corte"
        description="Máquina de lavar de abrir por cima, em corte, com a válvula, o pressostato, a bomba, o motor e a trava."
        props={{
          water: step(m.water / TUB, 0.05),
          filling: s.valve && fault !== 'valvula',
          draining: s.pump && fault !== 'bomba' && m.water > 0,
          agitate: s.motor === 'vaivem',
          spin: step(m.spin / SPIN_SPEED, 0.1),
          locked: s.locked,
          highlight: active
            ? HIGHLIGHT[m.phase === 'erro' ? (m.failed ?? 'parada') : m.phase]
            : 'nenhuma',
        }}
      />
      <div className="aparelho__botoes">
        <button
          type="button"
          className="lw__btn lw__btn--primary"
          onClick={() => setM(startWasher())}
        >
          {m.phase === 'parada' ? 'Iniciar o ciclo' : 'Recomeçar o ciclo'}
        </button>
      </div>
      <div
        className={`lw__status${status.tone ? ` lw__status--${status.tone}` : ''}`}
        role="status"
      >
        <span className="lw__status-dot" aria-hidden="true" />
        <p>
          <strong>{m.tripped ? 'Sem energia' : PHASE_NAMES[m.phase]}.</strong> {status.text}
        </p>
      </div>
      <dl className="lavadora__sinais">
        <div>
          <dt>Tempo de ciclo</dt>
          <dd>{formatNumber(m.t, 0)} min</dd>
        </div>
        <div>
          <dt>Água no tanque</dt>
          <dd>{formatNumber(m.water, 0)} L</dd>
        </div>
        {rows.map(([name, text, on]) => (
          <div key={name} data-ligado={on || undefined}>
            <dt>{name}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
