/*
 * Lesson 48.8: the workshop driver with four design choices. Every
 * combination was really compiled; the goal is to fit in the budget of the
 * same firmware in C.
 */
import { useId, useState } from 'react';
import BarraFlash from './BarraFlash';
import { bytes, diferenca, TOOLCHAIN } from './medidas';
import { INICIAL, maiorCusto, medir, OPCOES, orcamento, veredito, type Escolhas } from './oficina';
import '../m00/widget.css';
import '../embarcados/embarcados.css';

const CAMPOS: readonly { k: keyof Escolhas; nome: string }[] = [
  { k: 'interface', nome: 'Barramento' },
  { k: 'erros', nome: 'Erros' },
  { k: 'log', nome: 'Log pela serial' },
  { k: 'historico', nome: 'Histórico das leituras' },
];

export default function MedidorDeTamanho() {
  const titleId = useId();
  const [e, setE] = useState<Escolhas>(INICIAL);
  const m = medir(e);
  const o = orcamento(e);
  const v = veredito(e);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Oficina</p>
        <h3 className="lw__title" id={titleId}>
          Medição de tamanho do driver em C++
        </h3>
        <p className="lw__lead">
          O driver do termômetro com histórico e log. Faça as escolhas de projeto e compile: a meta
          é não passar do mesmo firmware escrito em C. Cada combinação foi compilada de verdade (
          {TOOLCHAIN}).
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          {CAMPOS.map(({ k, nome }) => (
            <label key={k} className="lw__field">
              <span className="lw__legend">{nome}</span>
              <select
                value={e[k]}
                onChange={(ev) => setE({ ...e, [k]: ev.target.value } as Escolhas)}
              >
                {OPCOES[k].map((op) => (
                  <option key={op.id} value={op.id}>
                    {op.nome}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <pre className="emb__code" tabIndex={0} aria-label="Saída do arm-none-eabi-size">
          <code>{`$ arm-none-eabi-size termometro.elf
flash ${String(m.flash).padStart(7)}   (meta em C: ${o.flash})
RAM   ${String(m.ram).padStart(7)}   (meta em C: ${o.ram})`}</code>
        </pre>
        <p className="lw__legend">Parte da flash de um microcontrolador de 32 kB</p>
        <BarraFlash flash={m.flash} limite={32768} rotulo="Driver em C++" />
        <div className="emb__tiles">
          <p className={`emb__tile ${m.flash <= o.flash ? 'emb__tile--ok' : 'emb__tile--danger'}`}>
            <span>Flash</span>
            <strong>{bytes(m.flash)}</strong>
            <span>{diferenca(m.flash - o.flash)} que o C</span>
          </p>
          <p className={`emb__tile ${m.ram <= o.ram ? 'emb__tile--ok' : 'emb__tile--danger'}`}>
            <span>RAM</span>
            <strong>{bytes(m.ram)}</strong>
            <span>{diferenca(m.ram - o.ram)} que o C</span>
          </p>
        </div>
        <p
          className={`lw__status ${v === 'dentro' ? 'lw__status--ok' : 'lw__status--danger'}`}
          aria-live="polite"
          data-veredito={v}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {v === 'dentro'
            ? 'Dentro da meta: o C++ não custou nada a mais que o C.'
            : 'Acima da meta.'}{' '}
          {maiorCusto(e)}
        </p>
      </div>
    </section>
  );
}
