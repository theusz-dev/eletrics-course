/* Lesson 20.3: the tracker climbing the power curve of eight panels, and the inverter's efficiency. */
import { useMemo, useState } from 'react';
import Viewer from '../../three/core/Viewer';
import { Frame, Range, Status, Values } from './Frame';
import { fmt } from './fmt';
import { RATED, STEP, efficiency, run, startAt, stringOf, type Tracker } from './mppt';
import Plot from './Plot';

export function MpptSearch() {
  const [shaded, setShaded] = useState(0);
  const curve = useMemo(() => stringOf(8, shaded), [shaded]);
  const [tracker, setTracker] = useState<Tracker | null>(null);
  const t = tracker ?? startAt(curve, curve.voc - 2);
  const points = curve.points.map((q) => [q.v, q.p] as const);
  const stuck = curve.mpp.p - t.p > 100;
  const near = Math.abs(t.v - curve.mpp.v) < 2 * STEP;

  const shade = (n: number) => {
    setShaded(n);
    setTracker(null);
  };

  return (
    <Frame
      title="O rastreador subindo a curva"
      lead={`Oito painéis em série. O MPPT começa em aberto, muda a tensão em ${STEP} V e segue no sentido em que a potência sobe (perturbar e observar).`}
    >
      <label className="lw__field">
        Painéis na sombra
        <select value={shaded} onChange={(e) => shade(Number(e.target.value))}>
          <option value={0}>Nenhum</option>
          <option value={2}>2 de 8</option>
          <option value={4}>4 de 8</option>
        </select>
      </label>
      <div className="solar__buttons">
        <button type="button" className="lw__btn" onClick={() => setTracker(run(curve, t, 1))}>
          Um passo
        </button>
        <button
          type="button"
          className="lw__btn lw__btn--primary"
          onClick={() => setTracker(run(curve, t, 60))}
        >
          Rastrear
        </button>
        <button
          type="button"
          className="lw__btn"
          onClick={() => setTracker(startAt(curve, curve.mpp.v))}
        >
          Varrer a curva toda
        </button>
        <button type="button" className="lw__btn" onClick={() => setTracker(null)}>
          Recomeçar
        </button>
      </div>
      <Plot
        series={[{ points, kind: 'line' }]}
        dot={[t.v, t.p]}
        xMax={400}
        yMax={3000}
        xLabel="Tensão (V)"
        yLabel="Potência (W)"
        summary={`Curva de potência. O rastreador está em ${fmt(t.v, 'V')}, com ${fmt(t.p, 'W')}.`}
      />
      <div className="lw__output" aria-live="polite">
        <Values
          items={[
            ['Tensão do rastreador', fmt(t.v, 'V')],
            ['Potência obtida', fmt(t.p, 'W')],
            ['Máximo possível', fmt(curve.mpp.p, 'W')],
          ]}
        />
        {stuck && tracker && !near ? (
          <Status tone="warn">
            Se o rastreador parou de ganhar potência longe do máximo, ele está preso num pico menor.
            Varra a curva toda.
          </Status>
        ) : (
          <Status tone={near ? 'ok' : 'warn'}>
            {near ? 'No ponto de máxima potência.' : 'Ainda procurando o máximo.'}
          </Status>
        )}
      </div>
    </Frame>
  );
}

/** Sine built by pulses of varying width, and the efficiency at each power. */
export function InverterView() {
  const [watts, setWatts] = useState(2000);
  const eta = efficiency(watts);
  const curve = Array.from({ length: 61 }, (_, i) => {
    const w = (RATED * i) / 60;
    return [w, efficiency(w) * 100] as const;
  });
  return (
    <Frame
      title="Dentro do inversor"
      lead="Um inversor de 3 kW de exemplo. Mude a potência dos painéis e veja a eficiência."
    >
      <Viewer
        part="solar-inverter"
        props={{ watts: Math.round(watts / 100) * 100 }}
        height={380}
        label="Modelo 3D de um inversor solar"
        description="Inversor de parede com conversor MPPT, capacitores, ponte H e filtro."
      />
      <Range
        label="Potência vinda dos painéis"
        value={watts}
        text={fmt(watts, 'W')}
        min={100}
        max={RATED}
        step={100}
        onChange={setWatts}
      />
      <Plot
        series={[{ points: curve.filter(([, e]) => e >= 80), kind: 'line' }]}
        dot={[watts, Math.max(80, eta * 100)]}
        xMax={RATED}
        yMin={80}
        yMax={100}
        xLabel="Potência de entrada (W)"
        yLabel="Eficiência (%)"
        summary={`A ${fmt(watts, 'W')} a eficiência é de ${fmt(eta * 100, '%', 1)}.`}
      />
      <div className="lw__output" aria-live="polite">
        <Values
          items={[
            ['Eficiência', fmt(eta * 100, '%', 1)],
            ['Entregue à casa', fmt(watts * eta, 'W')],
            ['Vira calor', fmt(watts * (1 - eta), 'W')],
          ]}
        />
      </div>
    </Frame>
  );
}
