/*
 * Lesson 32.3: train a small network live. Choose how many examples, how many
 * hidden neurons and the learning rate; train and watch the error fall, the
 * decision regions take shape and the test accuracy follow (or not) the
 * training accuracy.
 */
import { useId, useMemo, useState } from 'react';
import { formatNumber } from '../m00/formato';
import {
  TEST,
  accuracy,
  createNet,
  dataset,
  loss,
  parameterCount,
  predict,
  train,
  type Net,
} from './treino';
import '../m00/widget.css';
import './m32.css';

const S = 260;
const GRID = 26;
const SIZES = [12, 40, 120];
const HIDDEN = [0, 2, 4, 16];
const RATES = [0.1, 0.5, 2, 20];
const STEP = 200;

const px = (v: number) => ((v + 1) / 2) * S;

interface Run {
  net: Net;
  epochs: number;
  history: number[];
}

export default function TreinoAoVivo() {
  const titleId = useId();
  const [size, setSize] = useState(120);
  const [hidden, setHidden] = useState(4);
  const [rate, setRate] = useState(2);
  const data = useMemo(() => dataset(size, 11), [size]);
  const fresh = (h: number, d = data): Run => {
    const net = createNet(h);
    return { net, epochs: 0, history: [loss(net, d)] };
  };
  const [run, setRun] = useState<Run>(() => fresh(hidden));

  const restart = (opts: { size?: number; hidden?: number }) => {
    const nSize = opts.size ?? size;
    const nHidden = opts.hidden ?? hidden;
    setSize(nSize);
    setHidden(nHidden);
    setRun(fresh(nHidden, dataset(nSize, 11)));
  };

  const step = (epochs: number) => {
    let net = run.net;
    const history = [...run.history];
    const chunk = epochs / 10;
    for (let i = 0; i < 10; i++) {
      net = train(net, data, rate, chunk);
      history.push(loss(net, data));
    }
    setRun({ net, epochs: run.epochs + epochs, history });
  };

  const trainAcc = accuracy(run.net, data);
  const testAcc = accuracy(run.net, TEST);
  const cells: { x: number; y: number; p: number }[] = [];
  for (let i = 0; i < GRID; i++)
    for (let j = 0; j < GRID; j++) {
      const x = -1 + (2 * (i + 0.5)) / GRID;
      const y = -1 + (2 * (j + 0.5)) / GRID;
      cells.push({ x, y, p: predict(run.net, x, y) });
    }
  const maxLoss = Math.max(...run.history, 0.8);
  const lossPts = run.history
    .map(
      (l, i) =>
        `${(20 + (i / Math.max(run.history.length - 1, 1)) * (S - 30)).toFixed(1)},${(S - 20 - (Math.min(l, maxLoss) / maxLoss) * (S - 40)).toFixed(1)}`,
    )
    .join(' ');
  const gap = trainAcc - testAcc;
  const last = run.history[run.history.length - 1]!;
  const unstable = run.epochs > 0 && (!Number.isFinite(last) || last > 1.5);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Treinamento</p>
        <h3 className="lw__title" id={titleId}>
          Treine uma rede para achar o motor com defeito
        </h3>
        <p className="lw__lead">
          Cada ponto é uma medição de corrente e de vibração de uma bomba d&apos;água: verde é
          normal, vermelho é defeito. Os pontos cheios são o treino; o acerto no teste usa outras
          200 medições que a rede nunca vê.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Exemplos de treino</span>
            <select value={size} onChange={(e) => restart({ size: Number(e.target.value) })}>
              {SIZES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Neurônios na camada oculta</span>
            <select value={hidden} onChange={(e) => restart({ hidden: Number(e.target.value) })}>
              {HIDDEN.map((h) => (
                <option key={h} value={h}>
                  {h === 0 ? 'Nenhum (um neurônio só)' : h}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Taxa de aprendizado</span>
            <select value={rate} onChange={(e) => setRate(Number(e.target.value))}>
              {RATES.map((r) => (
                <option key={r} value={r}>
                  {formatNumber(r, r < 1 ? 1 : 0)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="lw__controls">
          <button type="button" className="lw__btn lw__btn--primary" onClick={() => step(STEP)}>
            Treinar {STEP} épocas
          </button>
          <button type="button" className="lw__btn" onClick={() => step(STEP * 10)}>
            Treinar 2.000 épocas
          </button>
          <button type="button" className="lw__btn" onClick={() => restart({})}>
            Recomeçar
          </button>
        </div>
        <div className="m32__grades">
          <figure>
            <svg
              className="m32__tela"
              viewBox={`0 0 ${S} ${S}`}
              role="img"
              aria-label={`Regiões de decisão da rede depois de ${run.epochs} épocas, com os ${size} exemplos de treino.`}
            >
              {cells.map((c, k) => (
                <rect
                  key={k}
                  x={px(c.x) - S / GRID / 2}
                  y={S - px(c.y) - S / GRID / 2}
                  width={S / GRID + 0.5}
                  height={S / GRID + 0.5}
                  fill={c.p > 0.5 ? '#ff6a4a' : '#48d17a'}
                  opacity={0.12 + 0.3 * Math.abs(c.p - 0.5)}
                />
              ))}
              {data.map((s, k) => (
                <circle
                  key={k}
                  cx={px(s.x)}
                  cy={S - px(s.y)}
                  r={3.5}
                  className={s.label ? 'm32__classe-b' : 'm32__classe-a'}
                />
              ))}
            </svg>
            <figcaption>Horizontal: corrente. Vertical: vibração.</figcaption>
          </figure>
          <figure>
            <svg
              className="m32__tela"
              viewBox={`0 0 ${S} ${S}`}
              role="img"
              aria-label={`Erro no treino ao longo das épocas: agora ${formatNumber(run.history[run.history.length - 1]!, 2)}.`}
            >
              <line x1={20} x2={S - 10} y1={S - 20} y2={S - 20} className="m32__grade" />
              <polyline className="m32__curva" points={lossPts} />
              <text x={20} y={14}>
                erro (entropia cruzada)
              </text>
              <text x={S - 10} y={S - 6} textAnchor="end">
                épocas
              </text>
            </svg>
            <figcaption>O erro no treino, que o treinamento tenta diminuir.</figcaption>
          </figure>
        </div>
        <div className="m32__numeros">
          <p className="m32__numero">
            <span>Épocas</span>
            <strong data-epocas>{formatNumber(run.epochs, 0)}</strong>
          </p>
          <p className="m32__numero">
            <span>Parâmetros</span>
            <strong>{parameterCount(hidden)}</strong>
          </p>
          <p className="m32__numero">
            <span>Acerto no treino</span>
            <strong data-treino>{formatNumber(trainAcc * 100, 0)} %</strong>
          </p>
          <p className="m32__numero">
            <span>Acerto no teste</span>
            <strong data-teste>{formatNumber(testAcc * 100, 0)} %</strong>
          </p>
        </div>
        <div role="status">
          {run.epochs === 0 ? (
            <p className="lw__status lw__status--warn">
              Pesos sorteados: a rede ainda chuta. Clique em treinar.
            </p>
          ) : unstable ? (
            <p className="lw__status lw__status--danger">
              <strong>O treino não converge.</strong> A taxa de aprendizado é tão grande que cada
              passo passa do ponto: o erro pula em vez de cair.
            </p>
          ) : gap > 0.15 ? (
            <p className="lw__status lw__status--danger">
              <strong>Sobreajuste.</strong> {formatNumber(trainAcc * 100, 0)} % no treino e só{' '}
              {formatNumber(testAcc * 100, 0)} % no teste: a rede decorou os exemplos em vez de
              aprender a regra.
            </p>
          ) : testAcc < 0.8 ? (
            <p className="lw__status lw__status--warn">
              <strong>Ainda erra muito.</strong> Treine mais, ou dê à rede mais neurônios: o normal
              fica no meio e os defeitos em volta, e uma linha reta não separa isso.
            </p>
          ) : (
            <p className="lw__status lw__status--ok">
              <strong>Aprendeu.</strong> O acerto no teste acompanha o do treino. Os erros que
              sobram são, em boa parte, medições anotadas errado de propósito.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
