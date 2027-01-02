/*
 * Lesson 53.7: the FMEA of the heater, with one action per failure mode and
 * the RPN recomputed, and a small fault tree with a common cause to switch on.
 */
import { useId, useState } from 'react';
import ArvoreDeFalhas from './ArvoreDeFalhas';
import {
  arvore,
  avaliar,
  P_FIRMWARE_TRAVADO,
  P_LIMITADOR_FALHA,
  P_RELE_COLADO,
  P_SENSOR_BAIXO,
  umEm,
} from './fmea';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m53.css';

export default function FmeaAquecedor() {
  const titleId = useId();
  const [aba, setAba] = useState<'fmea' | 'arvore'>('fmea');
  const [escolhas, setEscolhas] = useState<Record<string, string>>({});
  const [limitador, setLimitador] = useState(true);
  const [mesmoRele, setMesmoRele] = useState(false);
  const linhas = avaliar(escolhas);
  const a = arvore({ limitador, mesmoRele });

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Análise de falhas</p>
        <h3 className="lw__title" id={titleId}>
          FMEA e árvore de falhas de um aquecedor
        </h3>
        <p className="lw__lead">
          Na FMEA, escolha uma ação para cada modo de falha e veja a prioridade mudar. Na árvore,
          descubra o que uma causa comum faz com a probabilidade de superaquecer.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tabs" role="group" aria-label="Ferramenta">
          <button
            type="button"
            className="lw__btn"
            aria-pressed={aba === 'fmea'}
            onClick={() => setAba('fmea')}
          >
            FMEA
          </button>
          <button
            type="button"
            className="lw__btn"
            aria-pressed={aba === 'arvore'}
            onClick={() => setAba('arvore')}
          >
            Árvore de falhas
          </button>
        </div>
        {aba === 'fmea' ? (
          <div
            className="emb__scroll m53__tabela"
            tabIndex={0}
            role="region"
            aria-label="Tabela FMEA"
          >
            <table className="emb__table">
              <thead>
                <tr>
                  <th scope="col">Modo de falha e efeito</th>
                  <th scope="col">Ação</th>
                  <th scope="col">S</th>
                  <th scope="col">O</th>
                  <th scope="col">D</th>
                  <th scope="col">NPR</th>
                </tr>
              </thead>
              <tbody>
                {linhas.map((l) => (
                  <tr key={l.modo.id} data-modo={l.modo.id}>
                    <td>
                      <strong>
                        {l.modo.item}: {l.modo.modo}.
                      </strong>{' '}
                      {l.modo.efeito}.
                    </td>
                    <td>
                      <select
                        aria-label={`Ação para ${l.modo.item}: ${l.modo.modo}`}
                        value={escolhas[l.modo.id] ?? ''}
                        onChange={(e) =>
                          setEscolhas((x) => ({ ...x, [l.modo.id]: e.target.value }))
                        }
                      >
                        <option value="">Nenhuma</option>
                        {l.modo.acoes.map((ac) => (
                          <option key={ac.id} value={ac.id}>
                            {ac.texto}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="emb__num">{l.s}</td>
                    <td className="emb__num">{l.o}</td>
                    <td className="emb__num">{l.d}</td>
                    <td className="emb__num" data-npr>
                      <strong>{l.npr}</strong>
                      {l.npr !== l.nprAntes && <small> (era {l.nprAntes})</small>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="emb__reg">
            <ArvoreDeFalhas
              limitador={limitador}
              mesmoRele={mesmoRele}
              topo={a.topo}
              controle={a.controleFalhaLigado}
              p={{
                sensor: P_SENSOR_BAIXO,
                firmware: P_FIRMWARE_TRAVADO,
                rele: P_RELE_COLADO,
                limitador: P_LIMITADOR_FALHA,
              }}
            />
            <ul className="emb__reg">
              <li className="lw__note">
                <strong>Topo:</strong> o aquecedor superaquece = o controle falha ligado{' '}
                <strong>E</strong> {limitador ? 'o limitador falha' : '(não há limitador)'}
              </li>
              <li className="lw__note">
                <strong>O controle falha ligado</strong> = sensor lê baixo ({umEm(P_SENSOR_BAIXO)}{' '}
                por ano) <strong>OU</strong> firmware trava ligado ({umEm(P_FIRMWARE_TRAVADO)} por
                ano) <strong>OU</strong> relé cola ({umEm(P_RELE_COLADO)} por ano)
              </li>
              {limitador && (
                <li className="lw__note">
                  <strong>O limitador falha</strong> ({umEm(P_LIMITADOR_FALHA)} por ano)
                  {mesmoRele &&
                    ': mas ele desliga o mesmo relé, então o relé colado derrota os dois'}
                </li>
              )}
            </ul>
            <div className="lw__controls">
              <label className="lw__check">
                <input
                  type="checkbox"
                  checked={limitador}
                  onChange={(e) => setLimitador(e.target.checked)}
                />
                Limitador térmico independente
              </label>
              <label className="lw__check">
                <input
                  type="checkbox"
                  checked={mesmoRele}
                  disabled={!limitador}
                  onChange={(e) => setMesmoRele(e.target.checked)}
                />
                O limitador desliga pelo mesmo relé do controle
              </label>
            </div>
            <div className="emb__tiles">
              <div className="emb__tile">
                <span>Controle falha ligado</span>
                <strong>{umEm(a.controleFalhaLigado)} por ano</strong>
              </div>
              <div className={`emb__tile ${a.topo > 1e-5 ? 'emb__tile--danger' : 'emb__tile--ok'}`}>
                <span>Superaquecimento</span>
                <strong data-topo>{umEm(a.topo)} por ano</strong>
              </div>
            </div>
            <p className="lw__note">
              Com 100.000 aparelhos vendidos, são cerca de{' '}
              {a.topo * 1e5 >= 1 ? (
                <>
                  <strong>{Math.round(a.topo * 1e5).toLocaleString('pt-BR')}</strong>{' '}
                  superaquecimentos por ano.
                </>
              ) : (
                <>
                  <strong>1</strong> superaquecimento a cada{' '}
                  <strong>{Math.round(1 / (a.topo * 1e5)).toLocaleString('pt-BR')} anos</strong>.
                </>
              )}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
