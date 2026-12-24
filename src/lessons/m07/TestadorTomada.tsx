/*
 * Lesson 7.5 (tomadas e plugues): pick how an outlet was wired and see what a
 * common three-lamp outlet tester and a multimeter show, and what it means
 * for an appliance with a metal case. Logic in ./testador-tomada.ts.
 */
import { useId, useState } from 'react';
import Viewer from '../../three/core/Viewer';
import {
  CASES,
  FEED_LABEL,
  getCase,
  lampLit,
  PAIRS,
  reading,
  readingText,
  type CaseId,
  type Feed,
  type Pair,
} from './testador-tomada';
import '../m00/widget.css';
import './testador-tomada.css';

const PAIR_TEXT: Record<Pair, string> = {
  'F-N': 'F–N',
  'F-T': 'F–T',
  'N-T': 'N–T',
};

const SHORT: Record<Feed, string> = {
  fase: 'fase',
  fase2: 'outra fase',
  neutro: 'neutro',
  terra: 'terra',
  solto: 'solto',
};

export default function TestadorTomada({ poster }: { poster?: string }) {
  const id = useId();
  const [caseId, setCaseId] = useState<CaseId>('correta');
  const [tester, setTester] = useState(true);
  const c = getCase(caseId);
  const lit = PAIRS.map((p) => lampLit(c, p));
  const litText = PAIRS.filter((_, i) => lit[i])
    .map((p) => PAIR_TEXT[p])
    .join(', ');
  const summary = `Tomada com ${c.label.toLowerCase()}. Furo F com ${FEED_LABEL[c.feeds.F]}, furo N com ${FEED_LABEL[c.feeds.N]}, furo T com ${FEED_LABEL[c.feeds.T]}. Luzes acesas no testador: ${litText || 'nenhuma'}.`;

  return (
    <section className="lw tt" aria-labelledby={`${id}-titulo`}>
      <header className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          O testador de tomada e o multímetro
        </h3>
        <p className="lw__lead">
          Escolha como a tomada foi ligada e compare as luzes do testador com as três medidas do
          multímetro. F é o furo onde o instalador quis a fase; N, o do neutro; T, o do terra.
        </p>
      </header>

      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Como a tomada foi ligada</legend>
          <div className="lw__choices tt__choices">
            {CASES.map((k) => (
              <label key={k.id} className="lw__choice">
                <input
                  type="radio"
                  name={`${id}-ligacao`}
                  checked={k.id === caseId}
                  onChange={() => setCaseId(k.id)}
                />
                {k.label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="tt__scene">
          <Viewer
            part="outlet-tester"
            props={{
              f: c.feeds.F,
              n: c.feeds.N,
              t: c.id === 'neutro-no-terra' ? 'ponte' : c.feeds.T,
              lampFN: lit[0]!,
              lampFT: lit[1]!,
              lampNT: lit[2]!,
              tester,
            }}
            height={360}
            label="Tomada com o testador"
            description={summary}
            poster={poster}
          />
          <p className="tt__feeds">
            Furo F: {SHORT[c.feeds.F]} · Furo N: {SHORT[c.feeds.N]} · Furo T: {SHORT[c.feeds.T]}
          </p>
          <label className="lw__check">
            <input type="checkbox" checked={tester} onChange={(e) => setTester(e.target.checked)} />
            Testador encaixado na tomada
          </label>
        </div>

        <div className="lw__output" aria-live="polite">
          <div className="tt__table-wrap">
            <table className="tt__table">
              <caption className="lw__value-label">Multímetro em V~</caption>
              <thead>
                <tr>
                  <th scope="col">Entre</th>
                  <th scope="col">Leitura</th>
                  <th scope="col">Luz do testador</th>
                </tr>
              </thead>
              <tbody>
                {PAIRS.map((p, i) => (
                  <tr key={p}>
                    <th scope="row">{PAIR_TEXT[p]}</th>
                    <td className="num" data-reading={p}>
                      {readingText(reading(c, p))}
                    </td>
                    <td data-lamp={p} data-lit={lit[i] ? 'sim' : 'nao'}>
                      <span className={lit[i] ? 'tt__led is-on' : 'tt__led'} aria-hidden="true" />
                      {lit[i] ? 'acesa' : 'apagada'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div
            className={`lw__status ${c.danger ? 'lw__status--danger' : c.id === 'correta' ? 'lw__status--ok' : 'lw__status--warn'}`}
            data-verdict={c.id}
          >
            <span className="lw__status-dot" aria-hidden="true" />
            <div className="tt__verdict">
              <p>
                <strong>{c.danger ? 'Perigo. ' : ''}</strong>
                {c.verdict}
              </p>
              <p>
                <strong>Com um aparelho de carcaça metálica: </strong>
                {c.appliance}
              </p>
            </div>
          </div>
          <p className="lw__note">
            Modelo simplificado de uma instalação de 127/220 V. A ordem e as cores das luzes mudam
            de um testador para outro: leia a legenda impressa no seu. Um furo solto não acende nada
            (ou acende fraco), e o multímetro nele mostra um valor que não quer dizer nada.
          </p>
        </div>
      </div>
    </section>
  );
}
