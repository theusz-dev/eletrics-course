/*
 * Lesson 44.8: the full bench for the data logger of lesson 42.9. Each draw
 * puts a board with at most one defect on the bench; run the suite, read the
 * report, name the defect, draw again.
 */
import { useId, useState } from 'react';
import Palco from '../embarcados/Palco';
import LogView from './LogView';
import { DEFEITOS, rodarOficina, sortear, type DefeitoLogger } from './oficina';
import { useSequencia } from './useSequencia';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m44.css';

export default function BancadaCompleta({ poster }: { poster?: string }) {
  const titleId = useId();
  const [placa, setPlaca] = useState(1);
  const [defeito, setDefeito] = useState<DefeitoLogger>('sono');
  const [rodou, setRodou] = useState(false);
  const [escolha, setEscolha] = useState<DefeitoLogger | null>(null);
  const [placar, setPlacar] = useState({ certos: 0, total: 0 });
  const testes = rodou ? rodarOficina(defeito) : [];
  const sono = testes.find((t) => t.id === 'test_consumo_dormindo')?.medido ?? '';
  const base = { voltage: 5, reading: '3.300', relay: false };
  const quadros = rodou
    ? [
        {
          props: { ...base, on: true, current: 0.0138, led: 1 },
          legenda: 'Acordada: a placa puxa 13,8 mA.',
        },
        {
          props: {
            ...base,
            on: true,
            current: Number.parseFloat(sono.replace(',', '.')) / 1000,
            led: 0,
          },
          legenda: `Dormindo: a placa puxa ${sono}.`,
        },
        {
          props: { ...base, on: false, voltage: 0, current: 0, reading: '0.000', led: 0 },
          legenda: 'Teste de queda: a energia é cortada no meio de uma gravação.',
        },
        {
          props: { ...base, on: true, current: 0.0138, led: 1 },
          legenda: 'A energia volta, e o script confere o CRC de cada bloco.',
        },
      ]
    : [
        {
          props: { ...base, on: false, voltage: 0, current: 0, reading: '', led: 0 },
          legenda: 'Bancada parada: a alimentação da placa está desligada.',
        },
      ];
  const passo = useSequencia(rodou ? placa : 0, quadros.length, 1600);
  const cena = quadros[Math.min(passo, quadros.length - 1)]!;
  const falhas = testes.filter((t) => !t.passou).length;
  const certo = escolha === defeito;

  function escolher(d: DefeitoLogger) {
    if (escolha === null)
      setPlacar((p) => ({ certos: p.certos + (d === defeito ? 1 : 0), total: p.total + 1 }));
    setEscolha(d);
  }

  function proxima() {
    setDefeito((d) => sortear(Math.floor(Math.random() * 1e9), d));
    setPlaca((n) => n + 1);
    setRodou(false);
    setEscolha(null);
  }

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Oficina</p>
        <h3 className="lw__title" id={titleId}>
          Bancada do registrador de dados
        </h3>
        <p className="lw__lead">
          Seis testes automáticos com fonte, multímetro, relé e termômetro de referência. Cada placa
          do lote pode ter um defeito, ou nenhum. Rode a bateria e diga qual é.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="test-bench"
          props={cena.props}
          label="A bancada do registrador"
          description={`Fonte de bancada, multímetro, módulo relé e a placa número ${placa}. ${cena.legenda}`}
          poster={poster}
          caption={cena.legenda}
        />
        <p className="lw__note" data-placa={placa}>
          Na bancada: placa número {placa} do lote.
        </p>
        <button type="button" className="lw__btn lw__btn--primary" onClick={() => setRodou(true)}>
          Rodar pytest na placa {placa}
        </button>
        {rodou && (
          <>
            <LogView
              label={`Resultado dos testes da placa ${placa}`}
              lines={[
                { kind: 'in', text: '$ pytest -v --junitxml=relatorio.xml testes/' },
                ...testes.map((t) => ({
                  kind: t.passou ? ('out' as const) : ('err' as const),
                  text: `testes/test_logger.py::${t.id} ${t.passou ? 'PASSED' : 'FAILED'}`,
                })),
                {
                  kind: falhas ? ('err' as const) : ('out' as const),
                  text: falhas
                    ? `===== ${falhas} failed, ${testes.length - falhas} passed =====`
                    : `===== ${testes.length} passed =====`,
                },
              ]}
            />
            <div className="emb__scroll" tabIndex={0} aria-label="Relatório">
              <table className="emb__table" data-relatorio>
                <thead>
                  <tr>
                    <th>Teste</th>
                    <th>Medido</th>
                    <th>Limite</th>
                    <th>Resultado</th>
                  </tr>
                </thead>
                <tbody>
                  {testes.map((t) => (
                    <tr key={t.id}>
                      <td>{t.nome}</td>
                      <td className="emb__mono">{t.medido}</td>
                      <td>{t.limite}</td>
                      <td className={t.passou ? 'm44__pass' : 'm44__fail'}>
                        {t.passou ? 'passou' : 'falhou'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <fieldset className="lw__group">
              <legend className="lw__legend">Qual é o defeito da placa {placa}?</legend>
              <div className="lw__choices lw__choices--stack">
                {DEFEITOS.map((d) => (
                  <label key={d.id} className="lw__choice">
                    <input
                      type="radio"
                      name={`oficina-${placa}-${titleId}`}
                      checked={escolha === d.id}
                      onChange={() => escolher(d.id)}
                    />
                    {d.texto}
                  </label>
                ))}
              </div>
            </fieldset>
          </>
        )}
        {rodou && escolha !== null && (
          <p
            className={`lw__status ${certo ? 'lw__status--ok' : 'lw__status--danger'}`}
            aria-live="polite"
            data-diagnostico={certo ? 'certo' : 'errado'}
          >
            <span className="lw__status-dot" aria-hidden="true" />
            {certo
              ? `Isso. ${DEFEITOS.find((d) => d.id === defeito)!.porque}`
              : 'Ainda não. Veja qual linha do relatório falhou e o que ela mede.'}
          </p>
        )}
        <div className="emb__tabs">
          <button type="button" className="lw__btn" onClick={proxima}>
            Sortear a próxima placa
          </button>
        </div>
        <p className="lw__note" data-placar>
          Primeiros palpites certos: {placar.certos} de {placar.total}
        </p>
      </div>
    </section>
  );
}
