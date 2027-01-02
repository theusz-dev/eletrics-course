/*
 * Lesson 52.4: the 4 MB image read from the SPI flash. Entropy per 64 KB
 * block, hex dump and strings of the block you pick, and five blocks to
 * classify.
 */
import { useId, useMemo, useState } from 'react';
import {
  BLOCO,
  JEDEC,
  N_BLOCOS,
  PERGUNTAS_FLASH,
  REGIOES,
  amostra,
  capacidadeJedec,
  entropias,
  hexdump,
  strings,
  type Regiao,
} from './flash';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m52.css';

const hex = (n: number, d = 6) => `0x${n.toString(16).toUpperCase().padStart(d, '0')}`;
const br = (n: number) =>
  n.toLocaleString('pt-BR', { maximumFractionDigits: 2, minimumFractionDigits: 2 });

export default function ImagemDaFlash() {
  const titleId = useId();
  const [bloco, setBloco] = useState(0);
  const [resp, setResp] = useState<Record<number, Regiao | ''>>({});
  const h = useMemo(() => entropias(), []);
  const bytes = useMemo(() => amostra(bloco), [bloco]);
  const achadas = useMemo(() => strings(bytes).slice(0, 8), [bytes]);
  const certos = PERGUNTAS_FLASH.filter((q) => resp[q.bloco] === q.certo).length;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Imagem da flash</p>
        <h3 className="lw__title" id={titleId}>
          O que há dentro dos 4 MB
        </h3>
        <p className="lw__lead">
          A leitura da flash U2 virou um arquivo de 4 MB. Cada barra é um bloco de 64 KB e a altura
          é a entropia dele. Toque numa barra para ver os primeiros bytes e as strings.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Comando 0x9F (JEDEC ID)</span>
            <strong>
              {[JEDEC.fabricante, JEDEC.tipo, JEDEC.capacidade]
                .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
                .join(' ')}
            </strong>
          </p>
          <p className="emb__tile">
            <span>Capacidade: 2^0x16 bytes</span>
            <strong>
              {(capacidadeJedec(JEDEC.capacidade) / 1024 / 1024).toLocaleString('pt-BR')} MB
            </strong>
          </p>
        </div>
        <div className="re__strip" role="group" aria-label="Entropia de cada bloco de 64 KB">
          {h.map((e, b) => (
            <button
              key={b}
              type="button"
              aria-pressed={b === bloco}
              aria-label={`Bloco ${b}, ${hex(b * BLOCO)}: entropia ${br(e)}`}
              onClick={() => setBloco(b)}
            >
              <span style={{ height: `${Math.max(2, (e / 8) * 100)}%` }} />
            </button>
          ))}
        </div>
        <div className="re__axis" aria-hidden="true">
          <span>0x000000</span>
          <span>0x200000</span>
          <span>{hex(N_BLOCOS * BLOCO - 1)}</span>
        </div>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Bloco {bloco}</span>
            <strong data-bloco>{hex(bloco * BLOCO)}</strong>
          </p>
          <p className="emb__tile">
            <span>Entropia (0 a 8 bits por byte)</span>
            <strong data-entropia>{br(h[bloco]!)}</strong>
          </p>
        </div>
        <pre className="emb__code" tabIndex={0} aria-label="Primeiros 64 bytes do bloco">
          <code>{hexdump(bytes, bloco * BLOCO).join('\n')}</code>
        </pre>
        <p className="lw__note" data-strings>
          <strong>strings:</strong>{' '}
          {achadas.length
            ? achadas.map((s) => `"${s.texto}"`).join(', ')
            : 'nenhuma com 4 letras ou mais'}
        </p>

        <fieldset className="lw__group">
          <legend className="lw__legend">O que é cada bloco?</legend>
          <div className="emb__tiles">
            {PERGUNTAS_FLASH.map((q) => (
              <label key={q.bloco} className="lw__field">
                <span>
                  Bloco {q.bloco} ({hex(q.bloco * BLOCO)})
                </span>
                <select
                  aria-label={`Conteúdo do bloco ${q.bloco}`}
                  value={resp[q.bloco] ?? ''}
                  onChange={(e) => setResp((x) => ({ ...x, [q.bloco]: e.target.value as Regiao }))}
                >
                  <option value="">?</option>
                  {REGIOES.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.texto}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </fieldset>
        <p
          className={`lw__status ${certos === PERGUNTAS_FLASH.length ? 'lw__status--ok' : ''}`}
          data-classificados={certos}
          aria-live="polite"
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {certos === PERGUNTAS_FLASH.length
            ? 'Tudo certo: tabela e configuração no começo, firmware de atualização, registros, dados compactados e o resto apagado.'
            : `${certos} de ${PERGUNTAS_FLASH.length} blocos classificados certos.`}
        </p>
      </div>
    </section>
  );
}
