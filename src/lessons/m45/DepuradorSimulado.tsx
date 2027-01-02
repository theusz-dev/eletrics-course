/*
 * Lesson 45.2: a GDB session over SWD. The firmware ends in a HardFault; the
 * student uses breakpoints, a watchpoint, the backtrace, memory and the fault
 * registers to find who corrupted the pointer.
 */
import { useId, useRef, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import {
  ESTADO_INICIAL,
  LINHA,
  PROGRAMA,
  TEXTO_DO_COMANDO,
  executar,
  type Comando,
  type Estado,
} from './depurador';
import Palco from '../embarcados/Palco';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m45.css';

const ROTULO: Record<string, string> = {
  inicio: 'parado no início do main',
  'break-1': 'parado no breakpoint (1ª vez)',
  watch: 'parado no watchpoint',
  'break-2': 'parado no breakpoint (2ª vez)',
  hardfault: 'HardFault',
};

const CAUSAS = [
  {
    texto: 'O nome "TEMP_EXTERNA" não cabe em nome[8] e o strcpy escreveu por cima de saida',
    certo: true,
    porque:
      'Isso. Os bytes "ERNA" (0x45 0x52 0x4e 0x41) viraram o ponteiro 0x414e5245, e a escrita seguinte foi para um endereço sem memória. Troque strcpy por uma cópia com limite.',
  },
  {
    texto: 'O buffer_tx é pequeno demais para dois bytes',
    porque: 'buffer_tx tem 16 bytes e só recebe um por vez. O endereço da falha nem é dele.',
  },
  {
    texto: 'canal_enviar é chamada antes de o clock do periférico ser ligado',
    porque:
      'Não há periférico envolvido: canal.saida deveria apontar para a RAM. Olhe o BFAR e o print canal.',
  },
];

export default function DepuradorSimulado({ poster }: { poster?: string }) {
  const titleId = useId();
  const [estado, setEstado] = useState<Estado>(ESTADO_INICIAL);
  const [log, setLog] = useState<string[]>([
    'Conectado à placa pela sonda SWD. Parado no início do main.',
  ]);
  const [causa, setCausa] = useState<number | null>(null);
  const logRef = useRef<HTMLPreElement>(null);

  function rodar(c: Comando) {
    const r = executar(estado, c);
    setEstado(r.estado);
    setLog((l) => [...l, `(gdb) ${TEXTO_DO_COMANDO[c]}`, ...r.linhas].slice(-80));
    requestAnimationFrame(() => {
      if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
    });
  }

  const falhou = estado.ponto === 'hardfault';

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Depurador</p>
        <h3 className="lw__title" id={titleId}>
          Caçar um HardFault com o GDB
        </h3>
        <p className="lw__lead">
          A placa está ligada à sonda SWD. Rode o firmware, veja onde ele cai e descubra quem
          estragou o ponteiro. Cada botão manda o comando que você digitaria no GDB.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="cortex-board"
          props={{
            focus: falhou ? 'mcu' : 'depuracao',
            led: falhou ? 0 : 1,
            serial: log.length > 1,
          }}
          label="Placa em depuração"
          description={
            falhou
              ? 'O microcontrolador está em destaque: caiu em HardFault, e o LED do usuário apagou.'
              : 'A sonda de depuração, na parte da placa com o conector USB, está em destaque.'
          }
          poster={poster}
          height={340}
          caption={
            falhou
              ? 'O processador parou no HardFault_Handler, e a sonda ainda lê tudo.'
              : 'A parte com o USB é a sonda. Ela fala com o microcontrolador por SWDIO e SWCLK.'
          }
        />
        <CodeListing
          code={PROGRAMA}
          label="Firmware em depuração"
          on={falhou ? [] : [LINHA[estado.ponto]]}
          bad={falhou ? [LINHA.hardfault] : []}
        />
        <p
          className={`lw__status ${falhou ? 'lw__status--danger' : 'lw__status--warn'}`}
          data-estado={estado.ponto}
          aria-live="polite"
        >
          <span className="lw__status-dot" aria-hidden="true" />
          Estado: {ROTULO[estado.ponto]}
          {estado.breakpoint ? ' · breakpoint em canal_enviar' : ''}
          {estado.watchpoint ? ' · watchpoint em canal.saida' : ''}
        </p>
        <div className="m45__buttons" role="group" aria-label="Comandos do depurador">
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            onClick={() => rodar('continue')}
          >
            continue
          </button>
          <button
            type="button"
            className="lw__btn"
            aria-pressed={estado.breakpoint}
            onClick={() => rodar('break')}
          >
            break canal_enviar
          </button>
          <button
            type="button"
            className="lw__btn"
            aria-pressed={estado.watchpoint}
            onClick={() => rodar('watch')}
          >
            watch canal.saida
          </button>
          <button type="button" className="lw__btn" onClick={() => rodar('bt')}>
            bt
          </button>
          <button type="button" className="lw__btn" onClick={() => rodar('print')}>
            print canal
          </button>
          <button type="button" className="lw__btn" onClick={() => rodar('x')}>
            x/12xb &amp;canal
          </button>
          <button type="button" className="lw__btn" onClick={() => rodar('falha')}>
            registradores de falha
          </button>
          <button type="button" className="lw__btn" onClick={() => rodar('reset')}>
            monitor reset halt
          </button>
        </div>
        <div className="emb__term">
          <pre
            className="emb__term-log m45__gdb"
            ref={logRef}
            aria-live="polite"
            aria-label="Saída do GDB"
            tabIndex={0}
            data-gdb
          >
            {log.join('\n')}
          </pre>
        </div>
        <fieldset className="lw__group">
          <legend className="lw__legend">Qual é a causa da falha?</legend>
          <div className="lw__choices lw__choices--stack">
            {[1, 0, 2].map((i) => (
              <label key={i} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-causa`}
                  checked={causa === i}
                  onChange={() => setCausa(i)}
                />
                {CAUSAS[i]!.texto}
              </label>
            ))}
          </div>
        </fieldset>
        {causa !== null && (
          <p
            className={`lw__status ${CAUSAS[causa]!.certo ? 'lw__status--ok' : 'lw__status--danger'}`}
            aria-live="polite"
            data-diagnostico={CAUSAS[causa]!.certo ? 'certo' : 'errado'}
          >
            <span className="lw__status-dot" aria-hidden="true" />
            {CAUSAS[causa]!.porque}
          </p>
        )}
      </div>
    </section>
  );
}
