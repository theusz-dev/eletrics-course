/* Lesson 25.4: CC/CV charge of an NMC cell and what shortens its life. */
import { useState } from 'react';
import { chargeCurve, cycleLife } from './charge';
import { Choice, Frame, Range, Status, Values } from './Frame';
import Plot from './Plot';
import { fmt } from './fmt';

type Target = '4.2' | '4.1' | '4.0';

export default function CargaCcCv() {
  const [rate, setRate] = useState(0.5);
  const [target, setTarget] = useState<Target>('4.2');
  const [depth, setDepth] = useState(100);
  const [celsius, setCelsius] = useState(25);
  const v = Number(target);
  const c = chargeCurve(rate, v);
  const xMax = Math.max(60, Math.ceil(c.minutes / 30) * 30);
  const cycles = cycleLife({ depth: depth / 100, target: v, celsius, rate });
  const base = cycleLife({ depth: 1, target: 4.2, celsius: 25, rate: 0.5 });

  return (
    <Frame
      title="Corrente constante, depois tensão constante"
      lead="Uma célula NMC de 3.000 mAh carregando a partir de 10 %. O carregador limita a corrente até a tensão chegar ao alvo e então segura a tensão enquanto a corrente cai."
    >
      <div className="lw__controls lw__controls--cols">
        <Range
          label="Corrente de carga"
          value={rate}
          text={`${fmt(rate, 'C', 1)} (${fmt(rate * 3, 'A', 1)})`}
          min={0.2}
          max={2}
          step={0.1}
          onChange={setRate}
        />
        <Choice
          legend="Tensão final por célula"
          name="alvo"
          value={target}
          options={[
            ['4.2', '4,20 V (100 %)'],
            ['4.1', '4,10 V'],
            ['4.0', '4,00 V'],
          ]}
          onChange={setTarget}
        />
      </div>
      <Plot
        series={[{ points: c.volts, kind: 'a', name: 'Tensão' }]}
        xMax={xMax}
        yMin={3.4}
        yMax={4.3}
        xLabel="Tempo (min)"
        yLabel="Tensão (V)"
        summary={`Tensão subindo até ${fmt(v, 'V', 2)} e ficando constante.`}
      />
      <Plot
        series={[
          { points: c.soc.map(([t, s]) => [t, s * 100] as const), kind: 'a', name: 'Carga (%)' },
          {
            points: c.amps.map(([t, i]) => [t, (i / 2) * 100] as const),
            kind: 'c',
            name: 'Corrente (% de 2 C)',
          },
        ]}
        xMax={xMax}
        yMax={100}
        xLabel="Tempo (min)"
        yLabel="%"
        summary={`A carga chega a ${fmt(c.final * 100, '%')} em ${fmt(c.minutes, 'min')}; a corrente fica constante e depois cai.`}
      />
      <div className="lw__output" aria-live="polite">
        <Values
          items={[
            ['Até 80 %', Number.isNaN(c.to80) ? 'não chega' : fmt(c.to80, 'min')],
            ['Até o fim', fmt(c.minutes, 'min')],
            ['Carga final', fmt(c.final * 100, '%')],
          ]}
        />
      </div>
      <h4 className="lw__legend">E a vida útil?</h4>
      <div className="lw__controls lw__controls--cols">
        <Range
          label="Quanto você usa por ciclo"
          value={depth}
          text={`${depth} %`}
          min={20}
          max={100}
          step={10}
          onChange={setDepth}
        />
        <Range
          label="Temperatura da bateria"
          value={celsius}
          text={fmt(celsius, '°C')}
          min={10}
          max={45}
          step={5}
          onChange={setCelsius}
        />
      </div>
      <div className="lw__output" aria-live="polite">
        <Values
          items={[
            ['Ciclos até 80 % da capacidade', fmt(Math.round(cycles / 50) * 50, '')],
            ['Comparado ao uso padrão', `${fmt(cycles / base, '×', 1)}`],
          ]}
        />
        {cycles < base * 0.6 ? (
          <Status tone="danger">Calor e carga rápida juntos derrubam a vida da célula.</Status>
        ) : cycles > base * 1.5 ? (
          <Status tone="ok">Ciclos mais rasos e tensão final menor esticam a vida.</Status>
        ) : (
          <Status tone="warn">Perto do uso padrão: 100 % de ciclo, 4,2 V, 25 °C.</Status>
        )}
        <p className="lw__note">
          Estimativa de tendência, não de fabricante: a folha de dados da célula manda.
        </p>
      </div>
    </Frame>
  );
}
