/*
 * Lesson 32.5: a gesture wand. A classifier trained on 30 examples of each
 * gesture guesses what you did; the confusion matrix shows how it does on
 * 20 new takes of each one, for the person's variation, the sample rate and
 * the way the sensor is mounted.
 */
import { useId, useMemo, useState } from 'react';
import { formatNumber } from '../m00/formato';
import {
  GESTURES,
  VARIATION,
  best,
  classify,
  confusion,
  features,
  findGesture,
  matrixAccuracy,
  take,
  trainClassifier,
  vector,
  TRAINING,
  type GestureId,
  type Variation,
} from './acelerometro';
import '../m00/widget.css';
import './m32.css';

const RATES = [6, 10, 25, 50];
const VAR_LABEL: Record<Variation, string> = {
  pouca: 'Pouca (a mesma pessoa, com calma)',
  media: 'Média (como no treino)',
  muita: 'Muita (pessoas diferentes, com pressa)',
};

export default function VarinhaDeGestos() {
  const titleId = useId();
  const classifier = useMemo(() => trainClassifier(), []);
  const [gid, setG] = useState<GestureId>('circulo');
  const [variation, setVariation] = useState<Variation>('media');
  const [fs, setFs] = useState(TRAINING.fs);
  const [rotated, setRotated] = useState(false);
  const [seed, setSeed] = useState(1);

  const g = findGesture(gid);
  const tk = take(g, {
    fs,
    window: TRAINING.window,
    variation: VARIATION[variation],
    rotated,
    seed: seed * 101,
  });
  const p = classify(classifier, vector(features(tk, fs)));
  const guess = best(p);
  const matrix = useMemo(
    () => confusion(classifier, { fs, variation: VARIATION[variation], rotated }),
    [classifier, fs, variation, rotated],
  );
  const acc = matrixAccuracy(matrix);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Varinha de gestos</p>
        <h3 className="lw__title" id={titleId}>
          Faça um gesto e veja o que o modelo entende
        </h3>
        <p className="lw__lead">
          O modelo foi treinado com 30 exemplos de cada gesto, a 50 amostras por segundo, com o
          sensor montado reto. Mude as condições e veja o acerto mudar.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Gesto</span>
            <select value={gid} onChange={(e) => setG(e.target.value as GestureId)}>
              {GESTURES.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Variação de quem faz</span>
            <select value={variation} onChange={(e) => setVariation(e.target.value as Variation)}>
              {(Object.keys(VAR_LABEL) as Variation[]).map((v) => (
                <option key={v} value={v}>
                  {VAR_LABEL[v]}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Amostragem</span>
            <select value={fs} onChange={(e) => setFs(Number(e.target.value))}>
              {RATES.map((r) => (
                <option key={r} value={r}>
                  {r} por segundo
                </option>
              ))}
            </select>
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={rotated}
              onChange={(e) => setRotated(e.target.checked)}
            />
            Sensor montado girado 90°
          </label>
        </div>
        <div>
          <button type="button" className="lw__btn" onClick={() => setSeed(seed + 1)}>
            Fazer o gesto de novo
          </button>
        </div>
        <div className="m32__barras" aria-label="Probabilidade de cada gesto">
          {GESTURES.map((x) => (
            <div key={x.id} className="m32__barra">
              <span>{x.label}</span>
              <span className="m32__barra-trilho" aria-hidden="true">
                <span
                  style={{
                    width: `${p[x.id] * 100}%`,
                    background:
                      x.id === guess ? (guess === gid ? '#48d17a' : '#ff6a4a') : '#8ab4ff',
                  }}
                />
              </span>
              <strong>{formatNumber(p[x.id] * 100, 0)} %</strong>
            </div>
          ))}
        </div>
        <p className="m32__card" data-palpite={guess}>
          <span>
            <strong>O modelo diz:</strong> {findGesture(guess).label}
            {guess === gid ? '. Acertou.' : `. Errou: era ${g.label.toLowerCase()}.`}
          </span>
        </p>
        <div
          className="m32__rolagem"
          tabIndex={0}
          role="region"
          aria-label="Matriz de confusão (role para os lados)"
        >
          <table className="m32__tabela">
            <caption>
              Matriz de confusão: 20 tentativas de cada gesto (linhas: o que foi feito)
            </caption>
            <thead>
              <tr>
                <th scope="col">Feito ↓ / Entendido →</th>
                {GESTURES.map((x) => (
                  <th key={x.id} scope="col">
                    {x.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrix.map((row, i) => (
                <tr key={i}>
                  <th scope="row">{GESTURES[i]!.label}</th>
                  {row.map((v, j) => (
                    <td
                      key={j}
                      className={v === 0 ? undefined : i === j ? 'm32__certo' : 'm32__errado'}
                    >
                      {v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div role="status" data-acerto={Math.round(acc * 100)}>
          {acc >= 0.95 ? (
            <p className="lw__status lw__status--ok">
              <strong>Acerto de {formatNumber(acc * 100, 0)} %.</strong> As condições são parecidas
              com as do treino.
            </p>
          ) : rotated ? (
            <p className="lw__status lw__status--danger">
              <strong>Acerto de {formatNumber(acc * 100, 0)} %.</strong> Com o sensor girado, a
              gravidade aparece no eixo x em vez do z: para o modelo, tudo parece outra coisa.
            </p>
          ) : (
            <p className="lw__status lw__status--warn">
              <strong>Acerto de {formatNumber(acc * 100, 0)} %.</strong> As condições se afastaram
              das do treino. Veja na matriz quais gestos ele confunde.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
