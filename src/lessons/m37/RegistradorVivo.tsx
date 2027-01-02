/*
 * Lesson 37.3: read-modify-write on two registers of a generic GPIO port.
 * ODR (output data): set, clear, toggle or test one bit and watch the LED on
 * pin 5. MODER (pin mode): write a 2-bit field without touching the others.
 */
import { useId, useState } from 'react';
import BitRegister from '../embarcados/BitRegister';
import { applyBitOp, bit, readField, toHex, type BitOp } from '../embarcados/bits';
import Palco from '../embarcados/Palco';
import '../m00/widget.css';
import '../embarcados/embarcados.css';

const OPS: { id: BitOp; label: string }[] = [
  { id: 'set', label: 'Ligar o bit (|=)' },
  { id: 'clear', label: 'Desligar o bit (&= ~)' },
  { id: 'toggle', label: 'Inverter o bit (^=)' },
  { id: 'test', label: 'Testar o bit (&)' },
];

const MODES = ['Entrada', 'Saída', 'Função alternativa', 'Analógico'];

export default function RegistradorVivo({ poster }: { poster?: string }) {
  const titleId = useId();
  const [reg, setReg] = useState<'odr' | 'moder'>('odr');
  const [odr, setOdr] = useState(0);
  const [moder, setModer] = useState(0);
  const [n, setN] = useState(5);
  const [op, setOp] = useState<BitOp>('set');
  const [pin, setPin] = useState(5);
  const [mode, setMode] = useState(1);
  const [last, setLast] = useState<{
    code: string;
    before: number;
    after: number;
    mask: number;
    test?: boolean;
  }>();

  function run() {
    if (reg === 'odr') {
      const r = applyBitOp(odr, op, n, { name: 'GPIOA->ODR' });
      setLast({ code: r.code, before: odr, after: r.value, mask: r.mask, test: r.test });
      setOdr(r.value);
    } else {
      const r = applyBitOp(moder, 'write-field', pin * 2, {
        width: 2,
        fieldValue: mode,
        name: 'GPIOA->MODER',
      });
      setLast({ code: r.code, before: moder, after: r.value, mask: r.mask });
      setModer(r.value);
    }
  }

  const value = reg === 'odr' ? odr : moder;
  const changed = last ? (last.before ^ last.after) >>> 0 : 0;
  const names: Record<number, string> = {};
  if (reg === 'moder') for (let p = 0; p < 16; p++) names[p * 2] = `P${p}`;
  const pa5 = readField(moder, 10, 2);
  const ledOn = bit(odr, 5) === 1 && pa5 === 1;
  const ledText = ledOn
    ? 'Aceso'
    : bit(odr, 5) === 1
      ? 'Apagado: o PA5 não está como saída'
      : 'Apagado';

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Bits e máscaras</p>
        <h3 className="lw__title" id={titleId}>
          Mexa num registrador sem estragar os vizinhos
        </h3>
        <p className="lw__lead">
          Dois registradores de uma porta de pinos genérica. Clique nos bits para mudar à mão, ou
          escolha uma operação e veja a linha de C que faz a mesma coisa.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="cortex-board"
          props={{ led: ledOn ? 1 : 0 }}
          label="A placa de estudo"
          description={`Placa de estudo com o LED do PA5 ${ledOn ? 'aceso' : 'apagado'}.`}
          poster={poster}
          height={340}
          caption="O LED verde da placa está no PA5. Ele acende quando o bit 5 do ODR vale 1 e o PA5 está como saída."
        />
        <div className="emb__tabs" role="group" aria-label="Registrador">
          <button
            type="button"
            className="lw__btn"
            aria-pressed={reg === 'odr'}
            onClick={() => {
              setReg('odr');
              setLast(undefined);
            }}
          >
            ODR: saída dos pinos
          </button>
          <button
            type="button"
            className="lw__btn"
            aria-pressed={reg === 'moder'}
            onClick={() => {
              setReg('moder');
              setLast(undefined);
            }}
          >
            MODER: modo dos pinos
          </button>
        </div>
        <BitRegister
          value={value}
          bits={reg === 'odr' ? 16 : 32}
          label={reg === 'odr' ? 'GPIOA->ODR' : 'GPIOA->MODER'}
          mask={last?.mask ?? 0}
          changed={changed}
          names={names}
          onToggle={(k) => {
            const r = applyBitOp(value, 'toggle', k);
            setLast(undefined);
            if (reg === 'odr') setOdr(r.value);
            else setModer(r.value);
          }}
        />
        {reg === 'odr' ? (
          <div className="lw__controls lw__controls--cols">
            <label className="lw__field">
              <span className="lw__legend">Operação</span>
              <select value={op} onChange={(e) => setOp(e.target.value as BitOp)}>
                {OPS.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="lw__field">
              <span className="lw__legend">Bit</span>
              <select value={n} onChange={(e) => setN(Number(e.target.value))}>
                {Array.from({ length: 16 }, (_, k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </label>
          </div>
        ) : (
          <div className="lw__controls lw__controls--cols">
            <label className="lw__field">
              <span className="lw__legend">Pino</span>
              <select value={pin} onChange={(e) => setPin(Number(e.target.value))}>
                {Array.from({ length: 16 }, (_, k) => (
                  <option key={k} value={k}>
                    PA{k} (bits {k * 2 + 1} e {k * 2})
                  </option>
                ))}
              </select>
            </label>
            <label className="lw__field">
              <span className="lw__legend">Modo</span>
              <select value={mode} onChange={(e) => setMode(Number(e.target.value))}>
                {MODES.map((m, k) => (
                  <option key={k} value={k}>
                    {k.toString(2).padStart(2, '0')}: {m}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
        <button type="button" className="lw__btn lw__btn--primary" onClick={run}>
          Executar a linha de C
        </button>
        {last && (
          <div aria-live="polite">
            <p className="emb__mono emb__scroll" data-codigo>
              {last.code}
            </p>
            <p className="lw__note">
              Máscara {toHex(last.mask, 32)}. Antes {toHex(last.before, 32)}, depois{' '}
              {toHex(last.after, 32)}.
              {last.test !== undefined && (
                <strong data-teste>
                  {' '}
                  O bit está {last.test ? 'ligado (verdadeiro)' : 'desligado (falso)'}.
                </strong>
              )}
            </p>
          </div>
        )}
        <div className="emb__tiles">
          <p className={`emb__tile ${ledOn ? 'emb__tile--ok' : ''}`}>
            <span>LED no pino PA5</span>
            <strong data-led={ledOn ? 'aceso' : 'apagado'}>{ledText}</strong>
          </p>
          <p className="emb__tile">
            <span>Modo do PA5</span>
            <strong data-modo-pa5>{MODES[pa5]}</strong>
          </p>
        </div>
      </div>
    </section>
  );
}
