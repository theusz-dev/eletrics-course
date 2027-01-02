/*
 * Lesson 48.6: the temperature driver built with a virtual interface or a
 * template, on the board and in a test on the computer with a fake bus.
 * Plant the uint16_t bug and see which test catches it.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import { CHAMADA, CODIGO, DRIVER, FALSO, rodarTodos, TAMANHO, type Forma } from './duble';
import { bytes, diferenca } from './medidas';
import '../m00/widget.css';
import '../embarcados/embarcados.css';

function fmt(c: number | null): string {
  if (c === null) return 'sem valor (erro)';
  return `${(c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })} °C`;
}

export default function DubleDeTeste() {
  const titleId = useId();
  const [forma, setForma] = useState<Forma>('template');
  const [defeito, setDefeito] = useState(false);
  const [rodou, setRodou] = useState(false);
  const r = rodarTodos(defeito);
  const passaram = r.filter((x) => x.passou).length;
  const t = TAMANHO[forma];
  const outro = TAMANHO[forma === 'virtual' ? 'template' : 'virtual'];

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Polimorfismo estático</p>
        <h3 className="lw__title" id={titleId}>
          Driver trocado por um dublê de teste
        </h3>
        <p className="lw__lead">
          O termômetro conversa com o barramento I2C por uma interface. Na placa, ela é o I2C do
          chip; no computador, um barramento falso que devolve os bytes que o teste mandar.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Como o driver recebe o barramento</span>
            <select value={forma} onChange={(e) => setForma(e.target.value as Forma)}>
              <option value="virtual">Interface virtual</option>
              <option value="template">Parâmetro de template</option>
            </select>
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={defeito}
              onChange={(e) => {
                setDefeito(e.target.checked);
                setRodou(false);
              }}
            />
            Plantar o defeito: guardar a leitura em uint16_t
          </label>
        </div>
        <CodeListing code={CODIGO[forma]} label="A classe do driver" />
        <CodeListing code={DRIVER(defeito)} label="A conversão" bad={defeito ? [4] : []} />
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Flash na placa</span>
            <strong>{bytes(t.flash)}</strong>
            <span>{diferenca(t.flash - outro.flash)} que a outra forma</span>
          </p>
          <p className="emb__tile">
            <span>RAM na placa</span>
            <strong>{bytes(t.ram)}</strong>
          </p>
        </div>
        <p className="lw__legend">Como a leitura chega ao barramento (assembly real)</p>
        <CodeListing code={CHAMADA[forma]} label={`Chamada com ${forma}`} />
        <details>
          <summary>O barramento falso</summary>
          <CodeListing code={FALSO} label="BarramentoFalso" />
        </details>
        <button type="button" className="lw__btn lw__btn--primary" onClick={() => setRodou(true)}>
          Rodar os testes no computador
        </button>
        {rodou && (
          <>
            <table className="emb__table" data-testes={`${passaram}/${r.length}`}>
              <thead>
                <tr>
                  <th scope="col">Teste</th>
                  <th scope="col">Esperado</th>
                  <th scope="col">Obtido</th>
                  <th scope="col">Resultado</th>
                </tr>
              </thead>
              <tbody>
                {r.map((x) => (
                  <tr key={x.nome}>
                    <td className="emb__mono">{x.nome}</td>
                    <td>{fmt(x.esperado)}</td>
                    <td>{fmt(x.obtido)}</td>
                    <td>{x.passou ? 'passou' : 'FALHOU'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p
              className={`lw__status ${passaram === r.length ? 'lw__status--ok' : 'lw__status--danger'}`}
              aria-live="polite"
            >
              <span className="lw__status-dot" aria-hidden="true" />
              {passaram === r.length
                ? `${r.length} de ${r.length} testes passaram, em milissegundos, sem placa nenhuma.`
                : `${passaram} de ${r.length} passaram. O teste da temperatura negativa pegou o defeito antes de ele ir para um freezer.`}
            </p>
          </>
        )}
      </div>
    </section>
  );
}
