/*
 * Lesson 48.3: a sine table for the DAC computed by the compiler. Change
 * the number of points and the DAC resolution: the table, its bytes in
 * .rodata and the cost at run time update.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import { bytes } from './medidas';
import {
  bytesPorValor,
  CODIGO,
  CUSTO_MEDIDO,
  dumpRodata,
  frequencia,
  tabela,
  type Bits,
} from './seno';
import '../m00/widget.css';
import '../embarcados/embarcados.css';

const PONTOS = [16, 32, 64, 128, 256] as const;
const TAXA = 64_000;

export default function TabelaSeno() {
  const titleId = useId();
  const [n, setN] = useState<number>(64);
  const [bits, setBits] = useState<Bits>(12);
  const t = tabela(n, bits);
  const max = 2 ** bits - 1;
  const w = 320;
  const h = 120;
  const pts = t
    .flatMap((v, i) => {
      const x0 = (i / n) * w;
      const x1 = ((i + 1) / n) * w;
      const y = h - (v / max) * h;
      return [`${x0.toFixed(1)},${y.toFixed(1)}`, `${x1.toFixed(1)},${y.toFixed(1)}`];
    })
    .join(' ');
  const tam = n * bytesPorValor(bits);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">constexpr</p>
        <h3 className="lw__title" id={titleId}>
          Tabela de seno feita pelo compilador
        </h3>
        <p className="lw__lead">
          O timer entrega {TAXA.toLocaleString('pt-BR')} amostras por segundo ao conversor DA. A
          tabela é calculada ao compilar e gravada pronta na flash.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Pontos por ciclo (N)</span>
            <select value={n} onChange={(e) => setN(Number(e.target.value))}>
              {PONTOS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Resolução do DAC</span>
            <select value={bits} onChange={(e) => setBits(Number(e.target.value) as Bits)}>
              <option value={8}>8 bits (uint8_t)</option>
              <option value={12}>12 bits (uint16_t)</option>
            </select>
          </label>
        </div>
        <svg
          viewBox={`0 0 ${w} ${h}`}
          role="img"
          aria-label={`Forma de onda com ${n} degraus de 0 a ${max}`}
          style={{ width: '100%', height: 'auto', maxHeight: '10rem' }}
        >
          <line x1={0} x2={w} y1={h / 2} y2={h / 2} stroke="currentColor" strokeOpacity={0.2} />
          <polyline points={pts} fill="none" stroke="#4f86e8" strokeWidth={2} />
        </svg>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Frequência na saída</span>
            <strong data-frequencia>
              {frequencia(TAXA, n).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} Hz
            </strong>
          </p>
          <p className="emb__tile">
            <span>Tabela na flash</span>
            <strong data-bytes={tam}>{bytes(tam)}</strong>
          </p>
          <p className="emb__tile emb__tile--ok">
            <span>Cálculo ao rodar</span>
            <strong>nenhum</strong>
            <span>uma leitura por amostra</span>
          </p>
          <p className="emb__tile">
            <span>RAM</span>
            <strong>0 bytes</strong>
          </p>
        </div>
        <p className="lw__legend">Primeiros bytes da seção .rodata (little endian)</p>
        <pre className="emb__code" tabIndex={0} aria-label="Bytes da tabela na flash">
          <code>{dumpRodata(t, bits, 2).join('\n')}</code>
        </pre>
        <p className="lw__note">
          Primeiros valores: {t.slice(0, 5).join(', ')}… Chamando sinf() a cada amostra, o mesmo
          programa ganharia {bytes(CUSTO_MEDIDO.sinFloat)} de flash (com double,{' '}
          {bytes(CUSTO_MEDIDO.sinDouble)}) e gastaria de dezenas a centenas de ciclos por amostra
          (típico).
        </p>
        <details>
          <summary>O código C++ desta tabela</summary>
          <CodeListing code={CODIGO(n, bits)} label="Tabela de seno com constexpr" />
        </details>
      </div>
    </section>
  );
}
