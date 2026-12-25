/*
 * Lesson 22.8: a virtual OBD-II scanner on three cars with a hidden fault.
 * Read the code, watch live data, test, repair and check that the code does
 * not come back. Logic in obd-scanner.ts. `<ObdScanner client:visible />`.
 */
import { useId, useState } from 'react';
import {
  CARS,
  CODES,
  CONDITIONS,
  REPAIRS,
  TESTS,
  clearCodes,
  decodeDtc,
  driveCar,
  isFixed,
  liveData,
  newSession,
  repairCar,
  testResult,
  type CarId,
  type Condition,
  type RepairId,
  type TestId,
} from './obd-scanner';
import '../../lessons/m00/widget.css';
import './m22.css';

const signed = (n: number) => `${n > 0 ? '+' : ''}${n} %`;

export default function ObdScanner() {
  const id = useId();
  const [session, setSession] = useState(() => newSession('a'));
  const [condition, setCondition] = useState<Condition>('lenta');
  const [test, setTest] = useState<TestId | null>(null);
  const [repair, setRepair] = useState<RepairId>('sonda');
  const [drove, setDrove] = useState(false);

  const car = CARS[session.car];
  const data = liveData(session, condition);
  const code = decodeDtc(car.code)!;

  const pickCar = (next: CarId) => {
    setSession(newSession(next));
    setCondition('lenta');
    setTest(null);
    setDrove(false);
  };

  const verdict = () => {
    if (!drove) {
      return session.replaced
        ? 'Peça trocada. Apague o código e rode com o carro para conferir.'
        : 'Leia o código, compare os dados nas três situações e teste antes de trocar peça.';
    }
    if (isFixed(session)) {
      return session.stored
        ? 'O defeito foi resolvido, mas o código antigo ainda está na memória. Apague e rode de novo.'
        : `Resolvido: o código não voltou. Peças trocadas: ${session.replaced}.`;
    }
    return session.replaced
      ? 'O código voltou: o defeito continua. Volte aos dados e aos testes.'
      : 'O código voltou. Apagar o código não conserta nada.';
  };
  const solved = drove && isFixed(session) && !session.stored;

  return (
    <section className="lw m22 breakout" aria-labelledby={`${id}-titulo`}>
      <header className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          Scanner virtual
        </h3>
        <p className="lw__lead">
          Motor quente, chave ligada, scanner no conector. Os valores são ilustrativos, não são de
          um modelo real.
        </p>
      </header>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Carro na oficina</legend>
          <div className="lw__choices">
            {(Object.keys(CARS) as CarId[]).map((c) => (
              <label key={c} className="lw__choice">
                <input
                  type="radio"
                  name={`${id}-car`}
                  checked={session.car === c}
                  onChange={() => pickCar(c)}
                />
                <span>Carro {c.toUpperCase()}</span>
              </label>
            ))}
          </div>
          <p>
            <strong>Queixa:</strong> {car.complaint}
          </p>
        </fieldset>

        <div className="lw__output">
          <p className="lw__value-label">Códigos armazenados</p>
          {session.stored ? (
            <>
              <p className="lw__value">{car.code}</p>
              <p>{CODES[car.code]}</p>
              <p className="lw__note">
                {code.system}. {code.kind}. Área: {code.area.toLowerCase()}.
              </p>
            </>
          ) : (
            <p>Nenhum código na memória.</p>
          )}
          <div className="lw__choices">
            <button
              type="button"
              className="lw__btn"
              disabled={!session.stored}
              onClick={() => {
                setSession(clearCodes(session));
                setDrove(false);
              }}
            >
              Apagar códigos
            </button>
            <button
              type="button"
              className="lw__btn"
              onClick={() => {
                setSession(driveCar(session));
                setDrove(true);
              }}
            >
              Rodar com o carro
            </button>
          </div>
        </div>

        <fieldset className="lw__group">
          <legend className="lw__legend">Dados ao vivo em</legend>
          <div className="lw__choices">
            {CONDITIONS.map((c) => (
              <label key={c.id} className="lw__choice">
                <input
                  type="radio"
                  name={`${id}-cond`}
                  checked={condition === c.id}
                  onChange={() => setCondition(c.id)}
                />
                <span>{c.label}</span>
              </label>
            ))}
          </div>
          <table className="m22__data" aria-live="polite">
            <caption className="lw__sr">Dados ao vivo do motor</caption>
            <tbody>
              <tr>
                <th scope="row">Rotação</th>
                <td>{data.rpm.toLocaleString('pt-BR')} rpm</td>
              </tr>
              <tr>
                <th scope="row">Líquido de arrefecimento</th>
                <td>{data.coolant} °C</td>
              </tr>
              <tr>
                <th scope="row">Pressão no coletor (MAP)</th>
                <td>{data.map} kPa</td>
              </tr>
              <tr>
                <th scope="row">Correção de curto prazo</th>
                <td>{signed(data.stft)}</td>
              </tr>
              <tr>
                <th scope="row">Correção de longo prazo</th>
                <td>{signed(data.ltft)}</td>
              </tr>
              <tr>
                <th scope="row">Sonda lambda</th>
                <td>{data.o2}</td>
              </tr>
            </tbody>
          </table>
        </fieldset>

        <fieldset className="lw__group">
          <legend className="lw__legend">Testes no carro</legend>
          <div className="lw__choices lw__choices--stack">
            {(Object.keys(TESTS) as TestId[]).map((t) => (
              <button
                key={t}
                type="button"
                className="lw__btn"
                aria-pressed={test === t}
                onClick={() => setTest(t)}
              >
                {TESTS[t]}
              </button>
            ))}
          </div>
          <p className="lw__output" aria-live="polite">
            {test
              ? isFixed(session) && test !== 'sonda'
                ? 'Depois do reparo, está tudo em ordem.'
                : testResult(session.car, test)
              : 'Nenhum teste feito.'}
          </p>
        </fieldset>

        <div className="lw__controls">
          <label className="lw__field">
            <span>Reparo a fazer</span>
            <select value={repair} onChange={(e) => setRepair(e.target.value as RepairId)}>
              {(Object.keys(REPAIRS) as RepairId[]).map((r) => (
                <option key={r} value={r}>
                  {REPAIRS[r]}
                </option>
              ))}
            </select>
          </label>
          <div className="lw__choices">
            <button
              type="button"
              className="lw__btn lw__btn--primary"
              onClick={() => {
                setSession(repairCar(session, repair));
                setDrove(false);
              }}
            >
              Fazer o reparo
            </button>
            <button type="button" className="lw__btn" onClick={() => pickCar(session.car)}>
              Recomeçar este carro
            </button>
          </div>
        </div>

        <p className={`lw__status${solved ? ' lw__status--ok' : ''}`} aria-live="polite">
          <span className="lw__status-dot" aria-hidden="true" />
          <span>{verdict()}</span>
        </p>
      </div>
    </section>
  );
}
