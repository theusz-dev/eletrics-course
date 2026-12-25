/*
 * Lesson 19.8: the PLC scan in slow motion. The student changes the input
 * terminals at any moment and sees that the program only notices at the next
 * read, and that the outputs only change in the write phase.
 */
import { useEffect, useId, useState } from 'react';
import { LadderView } from '../ladder/LadderView';
import { Led } from '../ladder/MachinePanel';
import {
  INPUTS,
  OUTPUTS,
  PHASES,
  PROGRAM,
  SYMBOLS,
  initialScan,
  stepScan,
  tapB1,
  type Phase,
} from './scan-cycle';
import '../../m00/widget.css';
import '../ladder/ladder.css';
import './ciclo.css';

const SPEEDS = [
  { ms: 2500, label: 'Bem devagar' },
  { ms: 1200, label: 'Devagar' },
  { ms: 500, label: 'Mais rápido' },
] as const;

function phaseName(phase: Phase): string {
  if (phase.kind === 'entradas') return 'Ler as entradas';
  if (phase.kind === 'degrau') return `Executar o degrau ${phase.index + 1}`;
  if (phase.kind === 'saidas') return 'Atualizar as saídas';
  return 'Comunicação e autodiagnóstico';
}

function phaseText(phase: Phase): string {
  if (phase.kind === 'entradas')
    return 'O CLP copia o estado dos bornes de entrada para a memória (a imagem das entradas). Até a próxima leitura, o programa só enxerga essa foto.';
  if (phase.kind === 'degrau')
    return 'O programa roda um degrau de cada vez, de cima para baixo, usando a imagem das entradas. O resultado fica na imagem das saídas, ainda na memória.';
  if (phase.kind === 'saidas')
    return 'Só agora a imagem das saídas vai para os bornes: os relés de saída atracam ou soltam.';
  return 'O CLP conversa com o computador ou a IHM e confere o próprio funcionamento. Depois recomeça.';
}

export default function CicloDeVarredura() {
  const id = useId();
  const [start, setStart] = useState(false);
  const [stop, setStop] = useState(false);
  const [model, setModel] = useState(initialScan);
  /** Phase that has just run, -1 before the first step. */
  const [last, setLast] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [ms, setMs] = useState<number>(1200);
  // B0 is normally closed: the terminal is on while nobody presses it.
  const field = { I0: start, I1: !stop };

  const step = () => {
    setLast(model.next);
    setModel(stepScan(model, field));
  };

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      setLast(model.next);
      setModel(stepScan(model, { I0: start, I1: !stop }));
    }, ms);
    return () => window.clearTimeout(timer);
  }, [playing, ms, model, start, stop]);

  const reset = () => {
    setModel(initialScan());
    setLast(-1);
    setPlaying(false);
    setStart(false);
    setStop(false);
  };

  const phase = last < 0 ? null : PHASES[last]!;
  const bits = model.plc.bits;

  const table = (
    title: string,
    tags: readonly string[],
    values: Record<string, boolean>,
    live: boolean,
  ) => (
    <div className="ciclo__col" data-live={live ? 'true' : undefined}>
      <p className="lw__value-label">{title}</p>
      <ul>
        {tags.map((tag) => (
          <li key={tag}>
            <Led on={values[tag]} tag={tag} />
            <span>{SYMBOLS[tag]}</span>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <section
      className="lw lad ciclo breakout"
      aria-labelledby={`${id}-titulo`}
      data-widget="ciclo-de-varredura"
    >
      <header className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          O ciclo de varredura em câmera lenta
        </h3>
        <p className="lw__lead">
          Aperte os botões quando quiser e avance um passo de cada vez. Um CLP real faz a volta
          inteira em poucos milissegundos.
        </p>
      </header>
      <div className="lw__body">
        <div className="lad-panel__buttons">
          <button type="button" className="lw__btn lw__btn--primary" onClick={step}>
            Próximo passo
          </button>
          <button
            type="button"
            className="lw__btn"
            aria-pressed={playing}
            onClick={() => setPlaying((v) => !v)}
          >
            {playing ? 'Pausar' : 'Rodar sozinho'}
          </button>
          <label className="ciclo__speed">
            <span className="lw__sr">Velocidade</span>
            <select value={ms} onChange={(e) => setMs(Number(e.target.value))}>
              {SPEEDS.map((s) => (
                <option key={s.ms} value={s.ms}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="lw__btn" onClick={reset}>
            Recomeçar
          </button>
        </div>

        <fieldset className="lw__group">
          <legend className="lw__legend">No campo (mexa à vontade)</legend>
          <div className="lad-inputs">
            <button
              type="button"
              className="lad-input"
              aria-pressed={start}
              onClick={() => setStart((v) => !v)}
            >
              {start ? 'B1 apertado' : 'Apertar B1'}
              <Led on={field.I0} tag="I0" />
            </button>
            <button
              type="button"
              className="lad-input"
              aria-pressed={stop}
              onClick={() => setStop((v) => !v)}
            >
              {stop ? 'B0 apertado' : 'Apertar B0'}
              <Led on={field.I1} tag="I1" />
            </button>
            <button
              type="button"
              className="lad-input lad-input--push"
              onClick={() => setModel(tapB1(model))}
            >
              Toque rápido em B1
              <span className="lad-led">
                {model.tap === 'agora'
                  ? 'no borne agora'
                  : model.tap === 'lido'
                    ? 'foi lido'
                    : model.tap === 'perdido'
                      ? 'passou despercebido'
                      : 'aperta e solta'}
              </span>
            </button>
          </div>
        </fieldset>

        <ol className="ciclo__phases" aria-label="Fases do ciclo">
          {PHASES.map((ph, i) => (
            <li key={i} aria-current={i === last ? 'step' : undefined}>
              {phaseName(ph)}
            </li>
          ))}
        </ol>

        <div className="lw__output" aria-live={playing ? 'off' : 'polite'}>
          <p>
            <strong>{phase ? phaseName(phase) : 'Pronto para começar'}.</strong>{' '}
            {phase
              ? phaseText(phase)
              : 'Aperte “Próximo passo” para o CLP fazer a primeira leitura.'}
          </p>
          <p className="lw__note">
            Ciclos completos: <span className="num">{model.cycles}</span>
          </p>
        </div>

        <div className="ciclo__images">
          {table('Imagem das entradas', INPUTS, bits, phase?.kind === 'entradas')}
          {table('Imagem das saídas', OUTPUTS, bits, phase?.kind === 'degrau')}
          {table('Bornes de saída', OUTPUTS, model.terminals, phase?.kind === 'saidas')}
        </div>

        <div
          className="ciclo__program"
          data-rung={phase?.kind === 'degrau' ? phase.index + 1 : undefined}
        >
          <LadderView
            program={PROGRAM}
            ctx={{ power: model.power, state: model.plc, symbols: SYMBOLS }}
          />
        </div>
      </div>
    </section>
  );
}
