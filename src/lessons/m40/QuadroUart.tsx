/*
 * Lesson 40.2: a UART frame on the logic analyzer. Shift the receiver's
 * clock, add parity, release the RS-485 driver too early.
 */
import { useId, useState } from 'react';
import LogicAnalyzer from '../embarcados/LogicAnalyzer';
import { formatNumber } from '../m00/formato';
import type { Parity } from '../embarcados/logica';
import { driftAtLastBit, uartScenario } from './uart';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m40.css';

export default function QuadroUart() {
  const titleId = useId();
  const textId = useId();
  const errId = useId();
  const parId = useId();
  const [text, setText] = useState('Oi');
  const [err, setErr] = useState(0);
  const [parity, setParity] = useState<Parity>('nenhuma');
  const [cut, setCut] = useState(false);
  const safe = text.slice(0, 4) || ' ';
  const s = uartScenario(safe, err, parity, cut);
  const drift = driftAtLastBit(err, parity === 'nenhuma' ? 9 : 10);
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">UART</p>
        <h3 className="lw__title" id={titleId}>
          O quadro da UART no analisador lógico
        </h3>
        <p className="lw__lead">
          A placa manda um texto a 115.200 bit/s. O receptor tem o próprio relógio. Desregule o
          relógio dele e veja em que ponto os bits começam a ser lidos no lugar errado.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field" htmlFor={textId}>
            <span className="lw__legend">Texto enviado (até 4 letras)</span>
            <input
              id={textId}
              className="emb__mono m40__input"
              maxLength={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </label>
          <label className="lw__field" htmlFor={parId}>
            <span className="lw__legend">Paridade</span>
            <select id={parId} value={parity} onChange={(e) => setParity(e.target.value as Parity)}>
              <option value="nenhuma">Nenhuma (8N1)</option>
              <option value="par">Par (8E1)</option>
              <option value="impar">Ímpar (8O1)</option>
            </select>
          </label>
        </div>
        <label className="lw__range" htmlFor={errId}>
          <span className="lw__range-head">
            <span>Erro do relógio do receptor</span>
            <output className="emb__mono">{formatNumber(err, 1)} %</output>
          </span>
          <input
            id={errId}
            type="range"
            min={-8}
            max={8}
            step={0.5}
            value={err}
            onChange={(e) => setErr(Number(e.target.value))}
          />
        </label>
        <label className="lw__check">
          <input type="checkbox" checked={cut} onChange={(e) => setCut(e.target.checked)} />
          RS-485: o firmware volta o transceptor para recepção logo depois de escrever o último byte
          no registrador
        </label>
        <LogicAnalyzer
          traces={s.capture.traces}
          annotations={s.capture.annotations}
          dt={s.capture.dt}
          label="Captura da linha TX"
          scale={2}
        />
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Enviado</span>
            <strong>{s.sent}</strong>
          </p>
          <p className={`emb__tile ${s.ok ? 'emb__tile--ok' : 'emb__tile--danger'}`}>
            <span>Recebido</span>
            <strong data-recebido={s.received}>{s.received || '(nada)'}</strong>
          </p>
          <p className="emb__tile">
            <span>Desvio no último bit</span>
            <strong>{formatNumber(drift * 100, 0)} % de um bit</strong>
          </p>
        </div>
        <p
          className={`lw__status ${s.ok ? 'lw__status--ok' : 'lw__status--danger'}`}
          aria-live="polite"
          data-ok={s.ok ? 'sim' : 'nao'}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {s.ok
            ? 'O receptor acerta todos os bits. Ele amostra no meio de cada bit, e o desvio acumulado ainda não chegou a meio bit.'
            : cut
              ? 'O último byte chega com erro de quadro: o transceptor parou de transmitir antes de o bit de parada sair. Espere a flag TC (transmissão completa), não a TXE, antes de trocar a direção.'
              : 'O desvio acumulado passou de meio bit: o receptor amostra o bit vizinho. Na prática, a soma dos erros dos dois lados precisa ficar abaixo de uns 3 %.'}
        </p>
      </div>
    </section>
  );
}
