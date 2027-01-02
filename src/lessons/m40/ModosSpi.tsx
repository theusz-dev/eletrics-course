/*
 * Lesson 40.4: the controller reads the ID of an SPI flash in each of the
 * four modes, then a small NOR flash to write, erase and read.
 */
import { useId, useState } from 'react';
import LogicAnalyzer from '../embarcados/LogicAnalyzer';
import { hex2, type SpiMode } from '../embarcados/logica';
import { FLASH_ID, PAGE, flashApply, freshFlash, readIdCapture, type FlashOp } from './spi';
import Palco from '../embarcados/Palco';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m40.css';

const SHOW = 32;

export default function ModosSpi({ poster }: { poster?: string }) {
  const titleId = useId();
  const modeId = useId();
  const addrId = useId();
  const [mode, setMode] = useState<SpiMode>(1);
  const [mem, setMem] = useState<number[]>(() => {
    const m = freshFlash();
    m[0] = 0x12;
    m[1] = 0x34;
    return m;
  });
  const [wel, setWel] = useState(false);
  const [log, setLog] = useState<string[]>([
    'Memória com 0x12 0x34 nos dois primeiros bytes, de um teste anterior.',
  ]);
  const [addr, setAddr] = useState(0);
  const r = readIdCapture(0, mode);
  function run(cmd: FlashOp) {
    const res = flashApply(mem, wel, cmd);
    setMem(res.mem);
    setWel(res.wel);
    setLog((l) => [...res.log, ...l].slice(0, 6));
  }
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">SPI</p>
        <h3 className="lw__title" id={titleId}>
          Modos SPI e uma flash por dentro
        </h3>
        <p className="lw__lead">
          A memória trabalha no modo 0 e responde {FLASH_ID.map(hex2).join(' ')} ao comando 0x9F.
          Escolha o modo do controlador e veja o que ele lê. Depois grave e apague a memória.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="logger-bench"
          props={{ focus: 'spi', capturing: true }}
          label="A flash SPI na bancada, com o analisador lógico"
          description="Placa de estudo ligada a uma memória flash por quatro fios de sinal: CS, SCK, MOSI e MISO. Um analisador lógico escuta os quatro."
          poster={poster}
          caption="Quatro fios de sinal: CS (laranja), SCK (verde), MOSI (violeta) e MISO (rosa). Conte os fios e compare com os dois do I2C."
        />
        <label className="lw__field" htmlFor={modeId}>
          <span className="lw__legend">Modo do controlador (CPOL e CPHA)</span>
          <select
            id={modeId}
            value={mode}
            onChange={(e) => setMode(Number(e.target.value) as SpiMode)}
          >
            <option value={0}>Modo 0: clock parado em 0, lê na subida</option>
            <option value={1}>Modo 1: clock parado em 0, lê na descida</option>
            <option value={2}>Modo 2: clock parado em 1, lê na descida</option>
            <option value={3}>Modo 3: clock parado em 1, lê na subida</option>
          </select>
        </label>
        <LogicAnalyzer
          traces={r.capture.traces}
          dt={r.capture.dt}
          label="Captura do comando 0x9F"
          scale={2}
        />
        <p
          className={`lw__status ${r.ok ? 'lw__status--ok' : 'lw__status--danger'}`}
          aria-live="polite"
          data-id-lido={r.read.map(hex2).join(' ')}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          Lido: {r.read.map(hex2).join(' ')}.{' '}
          {r.ok
            ? mode === 3
              ? 'Certo: o modo 3 também lê na subida, e muitas memórias aceitam os dois.'
              : 'Certo.'
            : 'Errado: o controlador lê na borda em que a memória está trocando o bit. Os valores saem deslocados.'}
        </p>
        <div className="lw__group">
          <p className="lw__legend">A flash: 32 primeiros bytes, páginas de {PAGE} bytes</p>
          <div className="m40__grid" role="list" aria-label="Conteúdo da memória">
            {mem.slice(0, SHOW).map((b, i) => (
              <span
                key={i}
                role="listitem"
                className={`m40__byte${b === 0xff ? ' m40__byte--ff' : ''}${i % PAGE === 0 ? ' m40__byte--page' : ''}`}
                data-byte={i}
              >
                {b.toString(16).toUpperCase().padStart(2, '0')}
              </span>
            ))}
          </div>
          <div className="m40__row">
            <label className="lw__field" htmlFor={addrId}>
              <span className="lw__legend">Endereço para gravar</span>
              <input
                id={addrId}
                type="number"
                min={0}
                max={SHOW - 1}
                className="emb__mono m40__input"
                value={addr}
                onChange={(e) =>
                  setAddr(Math.max(0, Math.min(SHOW - 1, Number(e.target.value) || 0)))
                }
              />
            </label>
          </div>
          <div className="emb__tabs" role="group" aria-label="Comandos da flash">
            <button
              type="button"
              className="lw__btn"
              aria-pressed={wel}
              onClick={() => run({ op: 'wren' })}
            >
              WREN
            </button>
            <button
              type="button"
              className="lw__btn"
              onClick={() => run({ op: 'program', addr, data: [0xab, 0xcd, 0xef, 0x01] })}
            >
              Gravar AB CD EF 01
            </button>
            <button type="button" className="lw__btn" onClick={() => run({ op: 'erase', addr })}>
              Apagar o setor
            </button>
            <button
              type="button"
              className="lw__btn"
              onClick={() => run({ op: 'read', addr, length: 4 })}
            >
              Ler 4 bytes
            </button>
          </div>
          <pre className="m40__log" aria-live="polite" data-log>
            {log.join('\n')}
          </pre>
        </div>
      </div>
    </section>
  );
}
