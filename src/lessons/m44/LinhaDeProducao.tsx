/*
 * Lesson 44.7: a production line for a lot of 8 boards. One or two stations,
 * and a serial number counter kept on each computer or in one central place.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import LogView from './LogView';
import { csv, LOTE, PRODUCAO_PY, resumir, rodarLote, type Contador } from './producao';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m44.css';

export default function LinhaDeProducao() {
  const titleId = useId();
  const [estacoes, setEstacoes] = useState<1 | 2>(1);
  const [contador, setContador] = useState<Contador>('local');
  const [feitas, setFeitas] = useState(0);
  const todos = rodarLote(estacoes, contador);
  const rs = todos.slice(0, feitas);
  const r = resumir(rs);

  function mudar(f: () => void) {
    f();
    setFeitas(0);
  }

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Produção</p>
        <h3 className="lw__title" id={titleId}>
          Gravar e testar um lote
        </h3>
        <p className="lw__lead">
          Oito placas saem da montagem. O script grava o firmware, confere, dá um número de série,
          mede o consumo e registra tudo num CSV.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Estações de gravação</span>
            <select
              value={estacoes}
              onChange={(e) => mudar(() => setEstacoes(Number(e.target.value) as 1 | 2))}
            >
              <option value={1}>Uma estação</option>
              <option value={2}>Duas estações ao mesmo tempo</option>
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Contador do número de série</span>
            <select
              value={contador}
              onChange={(e) => mudar(() => setContador(e.target.value as Contador))}
            >
              <option value="local">Arquivo em cada computador</option>
              <option value="central">Um contador central para a fábrica</option>
            </select>
          </label>
        </div>
        <div className="emb__tabs" role="group" aria-label="Produção">
          <button
            type="button"
            className="lw__btn"
            disabled={feitas >= LOTE.length}
            onClick={() => setFeitas((n) => Math.min(LOTE.length, n + 1))}
          >
            Próxima placa
          </button>
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            onClick={() => setFeitas(LOTE.length)}
          >
            Produzir o lote inteiro
          </button>
          <button type="button" className="lw__btn" onClick={() => setFeitas(0)}>
            Recomeçar
          </button>
        </div>
        <div className="emb__scroll" tabIndex={0} aria-label="Placas produzidas">
          <table className="emb__table">
            <thead>
              <tr>
                <th>Placa</th>
                <th>Estação</th>
                <th>Número de série</th>
                <th>Gravações</th>
                <th>Resultado</th>
              </tr>
            </thead>
            <tbody>
              {rs.map((x) => (
                <tr key={x.posicao}>
                  <td>{x.posicao}</td>
                  <td>{x.estacao}</td>
                  <td className={`emb__mono ${x.duplicado ? 'm44__fail' : ''}`}>
                    {x.sn || '—'}
                    {x.duplicado ? ' (repetido!)' : ''}
                  </td>
                  <td className="emb__num">{x.gravacoes}</td>
                  <td className={x.destino === 'aprovada' ? 'm44__pass' : 'm44__fail'}>
                    {x.destino === 'aprovada'
                      ? 'aprovada'
                      : x.destino === 'reprovada'
                        ? `reprovada: ${x.motivo}`
                        : 'não detectada'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="emb__tiles">
          <p className="emb__tile emb__tile--ok">
            <span>Aprovadas</span>
            <strong data-aprovadas>{r.aprovadas}</strong>
          </p>
          <p className={`emb__tile ${r.reprovadas + r.naoDetectadas ? 'emb__tile--warn' : ''}`}>
            <span>Reprovadas e não detectadas</span>
            <strong>{r.reprovadas + r.naoDetectadas}</strong>
          </p>
          <p className={`emb__tile ${r.duplicados ? 'emb__tile--danger' : ''}`}>
            <span>Números de série repetidos</span>
            <strong data-duplicados>{r.duplicados}</strong>
          </p>
        </div>
        {feitas > 0 && (
          <LogView label="producao.csv" lines={csv(rs).map((text) => ({ kind: 'out', text }))} />
        )}
        {feitas === LOTE.length && (
          <p
            className={`lw__status ${r.duplicados ? 'lw__status--danger' : 'lw__status--ok'}`}
            aria-live="polite"
          >
            <span className="lw__status-dot" aria-hidden="true" />
            {r.duplicados
              ? `${r.duplicados} placas saíram com número repetido: as duas estações começaram o contador do mesmo ponto. Na nuvem, dois aparelhos com o mesmo número viram um só.`
              : `Lote completo: ${r.aprovadas} aprovadas, rendimento de ${r.rendimento} % no teste de fábrica, nenhum número repetido.`}
          </p>
        )}
        <CodeListing code={PRODUCAO_PY} label="Trecho de producao.py" />
      </div>
    </section>
  );
}
