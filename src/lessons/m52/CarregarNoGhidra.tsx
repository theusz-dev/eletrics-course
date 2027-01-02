/*
 * Lesson 52.5: load the raw firmware at a base address, read the vector
 * table, then identify the peripheral registers in a decompiled function and
 * give it a name.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import {
  BASES,
  CONSTANTES,
  FUN_UART,
  FUN_UART_NOMEADA,
  NOMES_FUNCAO,
  TAMANHO_IMAGEM,
  VETORES,
  VETOR_USART1,
  carregar,
  enderecoDoCodigo,
} from './ghidra';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m52.css';

const hex = (n: number) => `0x${(n >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
/** Fixed shuffles so the right option is not always first (and SSR matches). */
const ORDEM = [
  [1, 0, 2],
  [2, 1, 0],
  [0, 2, 1],
  [1, 2, 0],
];

export default function CarregarNoGhidra() {
  const titleId = useId();
  const [base, setBase] = useState(0);
  const [regs, setRegs] = useState<Record<number, number>>({});
  const [nome, setNome] = useState<number | undefined>();
  const c = carregar(base);
  const certo = c.dentro === c.total;
  const lista = [
    ...VETORES.slice(0, 4),
    { ...VETORES[15]!, nome: 'SysTick' },
    { nome: 'USART1 (IRQ 37)', valor: VETOR_USART1.valor },
  ];
  const regsOk = CONSTANTES.every((k, i) => regs[i] !== undefined && ORDEM[i]![regs[i]!] === 0);
  const nomesOrd = [1, 2, 0].map((i) => NOMES_FUNCAO[i]!);
  const nomeOk = nome !== undefined && nomesOrd[nome]!.certo;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Ghidra, passo a passo</p>
        <h3 className="lw__title" id={titleId}>
          Do binário cru às funções
        </h3>
        <p className="lw__lead">
          Um arquivo .bin de {TAMANHO_IMAGEM.toLocaleString('pt-BR')} bytes, sem nenhum símbolo.
          Primeiro, o endereço onde carregar; depois, o que uma função faz.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Endereço base da carga</legend>
          <div className="lw__choices">
            {BASES.map((b) => (
              <label key={b} className="lw__choice">
                <input type="radio" name="base" checked={base === b} onChange={() => setBase(b)} />
                {hex(b)}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="emb__scroll" tabIndex={0}>
          <table className="emb__table">
            <thead>
              <tr>
                <th>Vetor</th>
                <th>Valor lido</th>
                <th>Aponta para</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((v, i) => {
                const a = enderecoDoCodigo(v.valor);
                const inside = a >= base && a < base + TAMANHO_IMAGEM;
                return (
                  <tr key={`${v.nome}-${i}`}>
                    <td>{v.nome}</td>
                    <td className="emb__num">{hex(v.valor)}</td>
                    <td>
                      {i === 0
                        ? c.pilhaNaRam
                          ? 'topo da RAM'
                          : '—'
                        : inside
                          ? `código em ${hex(a)}`
                          : 'fora da imagem'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p
          className={`lw__status ${certo ? 'lw__status--ok' : 'lw__status--danger'}`}
          data-carga={certo ? 'certa' : 'errada'}
          aria-live="polite"
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {c.dentro} de {c.total} vetores caem dentro da imagem.{' '}
          {certo
            ? 'Base certa: a flash do STM32 começa em 0x0800_0000. O bit 0 ligado marca código Thumb.'
            : 'Com esta base, as funções apontadas não existem no arquivo. Tente outra.'}
        </p>

        {certo && (
          <>
            <CodeListing code={FUN_UART} label="Função descompilada, sem nomes" />
            <fieldset className="lw__group">
              <legend className="lw__legend">Que registrador é cada endereço?</legend>
              {CONSTANTES.map((k, i) => (
                <label key={k.endereco} className="lw__field">
                  <span className="emb__mono">{hex(k.endereco)}</span>
                  <select
                    aria-label={`Registrador em ${hex(k.endereco)}`}
                    value={regs[i] ?? ''}
                    onChange={(e) => setRegs((x) => ({ ...x, [i]: Number(e.target.value) }))}
                  >
                    <option value="">?</option>
                    {ORDEM[i]!.map((j, pos) => (
                      <option key={j} value={pos}>
                        {k.opcoes[j]}
                      </option>
                    ))}
                  </select>
                  {regs[i] !== undefined && (
                    <small className="lw__note">
                      {ORDEM[i]![regs[i]!] === 0
                        ? `Certo. ${k.explicacao}`
                        : 'Confira o endereço base do periférico e o deslocamento no manual.'}
                    </small>
                  )}
                </label>
              ))}
            </fieldset>
            <fieldset className="lw__group">
              <legend className="lw__legend">Nome da função</legend>
              <div className="lw__choices">
                {nomesOrd.map((n, i) => (
                  <label key={n.nome} className="lw__choice">
                    <input
                      type="radio"
                      name="nome-funcao"
                      checked={nome === i}
                      onChange={() => setNome(i)}
                    />
                    <span className="emb__mono">{n.nome}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            {nome !== undefined && (
              <p
                className={`lw__status ${nomeOk ? 'lw__status--ok' : 'lw__status--danger'}`}
                data-nome={nomeOk ? 'certo' : 'errado'}
              >
                <span className="lw__status-dot" aria-hidden="true" />
                {nomesOrd[nome]!.porque}
              </p>
            )}
            {regsOk && nomeOk && (
              <CodeListing code={FUN_UART_NOMEADA} label="A mesma função, com nomes" />
            )}
          </>
        )}
      </div>
    </section>
  );
}
