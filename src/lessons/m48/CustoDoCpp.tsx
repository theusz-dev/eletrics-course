/*
 * Lesson 48.1: the same firmware in C and in C++, then with each feature
 * people fear. Pick a version and compare flash and RAM with the C build.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import BarraFlash from './BarraFlash';
import { REFERENCIA, VERSOES, type Veredito } from './custo';
import { bytes, diferenca, TOOLCHAIN } from './medidas';
import '../m00/widget.css';
import '../embarcados/embarcados.css';

const SELO: Record<Veredito, { texto: string; classe: string }> = {
  gratis: { texto: 'De graça', classe: 'lw__status--ok' },
  quase: { texto: 'Custa pouco', classe: 'lw__status--ok' },
  caro: { texto: 'Caro', classe: 'lw__status--warn' },
  proibitivo: { texto: 'Não cabe', classe: 'lw__status--danger' },
};

const FLASH_64K = 65536;

export default function CustoDoCpp() {
  const titleId = useId();
  const [id, setId] = useState('classe');
  const v = VERSOES.find((x) => x.id === id)!;
  const ref = REFERENCIA.tamanho;
  const df = v.tamanho.flash - ref.flash;
  const dr = v.tamanho.ram - ref.ram;
  const selo = SELO[v.veredito];

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">O preço de cada recurso</p>
        <h3 className="lw__title" id={titleId}>
          O mesmo firmware em C e em C++
        </h3>
        <p className="lw__lead">
          Um LED num pino e um sensor lido por registrador. Escolha uma versão e compare com o C. Os
          números são de compilações reais ({TOOLCHAIN}).
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tabs" role="group" aria-label="Versão do firmware">
          {VERSOES.map((x) => (
            <button
              key={x.id}
              type="button"
              className="lw__btn"
              aria-pressed={x.id === id}
              onClick={() => setId(x.id)}
            >
              {x.nome}
            </button>
          ))}
        </div>
        <CodeListing code={v.codigo} label={`Código: ${v.nome}`} />
        <div className="emb__tiles">
          <p
            className={`emb__tile ${df > 5000 ? 'emb__tile--danger' : df > 500 ? 'emb__tile--warn' : df <= 0 ? 'emb__tile--ok' : ''}`}
          >
            <span>Flash</span>
            <strong data-flash={v.tamanho.flash}>{bytes(v.tamanho.flash)}</strong>
            <span>{df === 0 ? 'igual ao C' : `${diferenca(df)} que o C`}</span>
          </p>
          <p className="emb__tile">
            <span>RAM</span>
            <strong>{bytes(v.tamanho.ram)}</strong>
            <span>{dr === 0 ? 'igual ao C' : `${diferenca(dr)} que o C`}</span>
          </p>
        </div>
        <p className="lw__legend">Parte da flash de um microcontrolador de 64 kB</p>
        <BarraFlash flash={v.tamanho.flash} limite={FLASH_64K} rotulo={v.nome} />
        <p className={`lw__status ${selo.classe}`} aria-live="polite" data-veredito={v.veredito}>
          <span className="lw__status-dot" aria-hidden="true" />
          {selo.texto}. {v.explicacao}
        </p>
        <p className="lw__note">
          <strong>Como manter sob controle:</strong> <code>{v.como}</code>
        </p>
      </div>
    </section>
  );
}
