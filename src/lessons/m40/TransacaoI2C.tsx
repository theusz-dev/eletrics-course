/*
 * Lesson 40.3: an I2C register read bit by bit, a device that does not
 * answer, and the rise time set by the pull-up and the bus capacitance.
 */
import { useId, useState } from 'react';
import LogicAnalyzer from '../embarcados/LogicAnalyzer';
import { formatNumber, formatSI } from '../m00/formato';
import {
  MODES,
  checkPullUp,
  edgePath,
  i2cCapture,
  maxPullUp,
  minPullUp,
  type I2cCase,
  type ModeId,
} from './i2c';
import Palco from '../embarcados/Palco';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m40.css';

const CASES: readonly [I2cCase, string][] = [
  ['leitura', 'Ler o registrador 0x0F'],
  ['endereco-errado', 'Endereço sem dispositivo'],
];
const RES = [1_000, 1_500, 2_200, 4_700, 10_000, 40_000] as const;

export default function TransacaoI2C({ poster }: { poster?: string }) {
  const titleId = useId();
  const ids = [useId(), useId(), useId()];
  const [c, setC] = useState<I2cCase>('leitura');
  const [mode, setMode] = useState<ModeId>('rapido');
  const [r, setR] = useState<number>(4_700);
  const [cap, setCap] = useState(200);
  const capture = i2cCapture(c);
  const m = MODES.find((x) => x.id === mode)!;
  const chk = checkPullUp(mode, r, cap * 1e-12);
  const rLabel = (v: number) =>
    v === 40_000 ? 'interno (~40 kΩ)' : `${formatNumber(v / 1000, 1)} kΩ`;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">I2C</p>
        <h3 className="lw__title" id={titleId}>
          Uma transação I2C, bit a bit
        </h3>
        <p className="lw__lead">
          O microcontrolador lê dois bytes do registrador 0x0F de um sensor no endereço 0x44. Depois
          escolha o pull-up e veja se a borda sobe a tempo.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="logger-bench"
          props={{ focus: 'i2c', capturing: true }}
          label="O sensor I2C na bancada, com o analisador lógico"
          description="Placa de estudo ligada a um sensor por dois fios de sinal, SCL amarelo e SDA azul. Um analisador lógico escuta os dois."
          poster={poster}
          caption="Dois fios de sinal bastam: SCL (amarelo) e SDA (azul). O analisador escuta os mesmos dois fios que aparecem na tela."
        />
        <div className="emb__tabs" role="group" aria-label="Transação">
          {CASES.map(([k, l]) => (
            <button
              key={k}
              type="button"
              className="lw__btn"
              aria-pressed={c === k}
              onClick={() => setC(k)}
            >
              {l}
            </button>
          ))}
        </div>
        <LogicAnalyzer
          traces={capture.traces}
          annotations={capture.annotations}
          dt={capture.dt}
          label="Captura de SCL e SDA"
          scale={2}
        />
        <p className="lw__note" data-transacao={c}>
          {c === 'leitura'
            ? 'START, endereço com o bit de escrita, o número do registrador, START repetido, endereço com o bit de leitura, dois bytes e STOP. O mestre responde NACK ao último byte para avisar que terminou.'
            : 'Ninguém segura o SDA em 0 no nono pulso: NACK. O firmware precisa tratar isso como erro, não seguir em frente.'}
        </p>
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field" htmlFor={ids[0]}>
            <span className="lw__legend">Velocidade</span>
            <select id={ids[0]} value={mode} onChange={(e) => setMode(e.target.value as ModeId)}>
              {MODES.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field" htmlFor={ids[1]}>
            <span className="lw__legend">Pull-up</span>
            <select id={ids[1]} value={r} onChange={(e) => setR(Number(e.target.value))}>
              {RES.map((v) => (
                <option key={v} value={v}>
                  {rLabel(v)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="lw__range" htmlFor={ids[2]}>
          <span className="lw__range-head">
            <span>Capacitância do barramento (chips, trilhas e cabo)</span>
            <output className="emb__mono">{cap} pF</output>
          </span>
          <input
            id={ids[2]}
            type="range"
            min={50}
            max={400}
            step={10}
            value={cap}
            onChange={(e) => setCap(Number(e.target.value))}
          />
        </label>
        <svg
          className="m40__svg"
          viewBox="0 0 640 110"
          role="img"
          aria-label={`SCL em dois períodos, com subida de ${formatSI(chk.rise, 's')}`}
        >
          <line className="m40__limit" x1={0} x2={640} y1={4 + 0.3 * 102} y2={4 + 0.3 * 102} />
          <path className="m40__edge" d={edgePath(r, cap * 1e-12, m.freq, 640, 110)} />
          <text x={6} y={14}>
            3,3 V
          </text>
          <text x={6} y={4 + 0.3 * 102 - 4}>
            nível alto mínimo (70 %)
          </text>
        </svg>
        <div className="emb__tiles">
          <p className={`emb__tile ${chk.tooWeak ? 'emb__tile--danger' : 'emb__tile--ok'}`}>
            <span>Tempo de subida (30 % a 70 %)</span>
            <strong data-subida={Math.round(chk.rise * 1e9)}>{formatSI(chk.rise, 's')}</strong>
          </p>
          <p className="emb__tile">
            <span>Máximo da norma</span>
            <strong>{formatSI(m.maxRise, 's')}</strong>
          </p>
          <p className="emb__tile">
            <span>Faixa de pull-up que serve</span>
            <strong>
              {formatNumber(minPullUp() / 1000, 1)} a{' '}
              {formatNumber(maxPullUp(mode, cap * 1e-12) / 1000, 1)} kΩ
            </strong>
          </p>
        </div>
        <p
          className={`lw__status ${chk.ok ? 'lw__status--ok' : 'lw__status--danger'}`}
          aria-live="polite"
          data-pullup={chk.ok ? 'ok' : chk.tooWeak ? 'fraco' : 'forte'}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {chk.ok
            ? 'A borda sobe a tempo e os chips conseguem puxar a linha para baixo.'
            : chk.tooWeak
              ? 'O pull-up é fraco demais para essa capacitância: a linha não chega ao nível alto antes de o clock descer. Bits lidos errado, às vezes.'
              : 'O pull-up é forte demais: um chip de I2C só garante puxar 3 mA até 0,4 V. Com menos de 967 Ω, o nível baixo fica alto demais.'}
        </p>
      </div>
    </section>
  );
}
