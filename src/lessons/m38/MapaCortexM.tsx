/*
 * Lesson 38.1: type an address (or pick one) and see where it falls in the
 * Cortex-M memory map and on the study board.
 */
import { useId, useState } from 'react';
import { REGIONS, locate, parseAddress } from './chip';
import { formatAddress } from '../embarcados/memoria';
import Palco from '../embarcados/Palco';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m38.css';

const EXAMPLES: readonly { label: string; address: number }[] = [
  { label: 'Tabela de vetores', address: 0x0800_0000 },
  { label: 'Uma variável global', address: 0x2000_0010 },
  { label: 'GPIOA->ODR', address: 0x4002_0014 },
  { label: 'SysTick', address: 0xe000_e010 },
  { label: 'Depois do fim da RAM', address: 0x2002_0000 },
];

/** Block of the memory map → block of the 3D die. */
const DIE_BLOCK: Record<string, string> = {
  alias: 'flash',
  flash: 'flash',
  sram: 'sram',
  tim2: 'timers',
  usart2: 'serial',
  adc1: 'adc',
  gpioa: 'gpio',
  gpiob: 'gpio',
  gpioc: 'gpio',
  rcc: 'clock',
  dma2: 'dma',
  systick: 'nucleo',
  nvic: 'nvic',
  scb: 'nucleo',
};

export default function MapaCortexM({ poster }: { poster?: string }) {
  const titleId = useId();
  const inputId = useId();
  const [text, setText] = useState('0x4002_0014');
  const parsed = parseAddress(text);
  const l = parsed === null ? null : locate(parsed);

  const focus = (l?.block && DIE_BLOCK[l.block.id]) ?? 'nenhum';
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Mapa de memória</p>
        <h3 className="lw__title" id={titleId}>
          4 GB de endereços, e o que mora em cada um
        </h3>
        <p className="lw__lead">
          Todo Cortex-M divide os endereços de 32 bits nas mesmas regiões. Digite um endereço ou
          escolha um exemplo e veja onde ele cai na placa de estudo.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="mcu-die"
          props={{
            focus,
            flow:
              focus === 'nenhum' || focus === 'nucleo' || focus === 'nvic'
                ? 'nenhum'
                : focus === 'flash'
                  ? 'busca'
                  : focus === 'sram'
                    ? 'dados'
                    : 'periferico',
          }}
          label="O chip da placa de estudo, aberto"
          description={`Chip aberto, com os blocos de silício à vista. ${l?.block ? `Aceso: ${l.block.name}.` : 'Nenhum bloco aceso: não há nada neste endereço.'}`}
          poster={poster}
          caption={
            l?.block
              ? `O núcleo põe o endereço no barramento, e quem responde é: ${l.block.name}.`
              : 'O endereço vai para o barramento e nenhum bloco do chip responde.'
          }
        />
        <div className="emb__tabs" role="group" aria-label="Exemplos">
          {EXAMPLES.map((e) => (
            <button
              key={e.label}
              type="button"
              className="lw__btn"
              aria-pressed={parsed === e.address}
              onClick={() => setText(formatAddress(e.address))}
            >
              {e.label}
            </button>
          ))}
        </div>
        <label className="lw__field" htmlFor={inputId}>
          <span className="lw__legend">Endereço (hexadecimal)</span>
          <input
            id={inputId}
            className="emb__mono m38__input"
            value={text}
            spellCheck={false}
            autoComplete="off"
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        <ol
          className="m38__map"
          aria-label="Regiões do mapa, do endereço mais alto para o mais baixo"
        >
          {[...REGIONS].reverse().map((r) => (
            <li
              key={r.id}
              className={`m38__region${l?.region.id === r.id ? ' m38__region--on' : ''}`}
              aria-current={l?.region.id === r.id ? 'true' : undefined}
            >
              <span className="emb__mono">
                {formatAddress(r.start)} a {formatAddress(r.end)}
              </span>
              <strong>{r.name}</strong>
              <small>{r.what}</small>
            </li>
          ))}
        </ol>
        {l ? (
          <>
            <div className="emb__tiles">
              <p className="emb__tile">
                <span>Região</span>
                <strong data-regiao={l.region.id}>{l.region.name}</strong>
              </p>
              <p className={`emb__tile ${l.faults ? 'emb__tile--danger' : 'emb__tile--ok'}`}>
                <span>Na placa de estudo</span>
                <strong data-bloco={l.block?.id ?? 'nada'}>
                  {l.block ? l.block.name : 'Nada aqui'}
                </strong>
              </p>
              {l.block && (
                <p className="emb__tile">
                  <span>Distância até a base</span>
                  <strong>+0x{l.offset!.toString(16).toUpperCase()}</strong>
                </p>
              )}
            </div>
            <p
              className={`lw__status ${l.faults ? 'lw__status--danger' : 'lw__status--ok'}`}
              aria-live="polite"
              data-falha={l.faults ? 'sim' : 'nao'}
            >
              <span className="lw__status-dot" aria-hidden="true" />
              {l.faults
                ? 'Nesta placa não há memória nem periférico neste endereço. Ler ou escrever aqui gera uma BusFault, que vira HardFault.'
                : l.block!.what}
            </p>
          </>
        ) : (
          <p className="lw__status lw__status--warn" aria-live="polite">
            <span className="lw__status-dot" aria-hidden="true" />
            Digite até 8 dígitos hexadecimais, como 0x2000_0000.
          </p>
        )}
      </div>
    </section>
  );
}
