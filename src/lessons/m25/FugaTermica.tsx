/* Lesson 25.8: heat in against heat out in one 18650 cell, and thermal runaway. */
import { useState } from 'react';
import { Choice, Frame, Range, Status, Values } from './Frame';
import Plot from './Plot';
import { fmt } from './fmt';
import { simulate } from './thermal';

export default function FugaTermica() {
  const [amps, setAmps] = useState(5);
  const [short, setShort] = useState(0);
  const [air, setAir] = useState(25);
  const [soc, setSoc] = useState<'1' | '0.3'>('1');
  const run = simulate({ amps, shortWatts: short, air, soc: Number(soc), seconds: 3600 });
  const minutes = run.points.map(([t, c]) => [t / 60, c] as const);

  return (
    <Frame
      title="Calor que entra, calor que sai"
      lead="Uma célula 18650 sozinha no ar, por uma hora. O calor entra pela corrente, por um curto interno e pelas reações dentro dela, que crescem muito com a temperatura."
    >
      <div className="lw__controls lw__controls--cols">
        <Range
          label="Corrente"
          value={amps}
          text={fmt(amps, 'A')}
          min={0}
          max={25}
          onChange={setAmps}
        />
        <Range
          label="Curto interno (amassado, partícula de metal)"
          value={short}
          text={fmt(short, 'W')}
          min={0}
          max={15}
          onChange={setShort}
        />
        <Range
          label="Temperatura do ar"
          value={air}
          text={fmt(air, '°C')}
          min={20}
          max={60}
          step={5}
          onChange={setAir}
        />
        <Choice
          legend="Carga da célula"
          name="carga"
          value={soc}
          options={[
            ['1', 'Cheia'],
            ['0.3', '30 %'],
          ]}
          onChange={setSoc}
        />
      </div>
      <Plot
        series={[{ points: minutes, kind: 'a' }]}
        xMax={60}
        yMax={250}
        xLabel="Tempo (min)"
        yLabel="Temperatura (°C)"
        limits={[130]}
        summary={
          run.runaway
            ? `A temperatura dispara depois de ${fmt((run.seconds ?? 0) / 60, 'min')}: fuga térmica.`
            : `A temperatura estabiliza perto de ${fmt(run.peak, '°C')}.`
        }
      />
      <div className="lw__output" aria-live="polite">
        <Values
          items={[
            ['Calor da corrente (RI²)', fmt(amps * amps * 0.025, 'W', 1)],
            ['Máxima em uma hora', run.runaway ? 'disparou' : fmt(run.peak, '°C')],
          ]}
        />
        {run.runaway ? (
          <Status tone="danger">
            Fuga térmica em {fmt((run.seconds ?? 0) / 60, 'min')}: passou do ponto em que a célula
            se aquece mais depressa do que perde calor. A partir daí, nada de fora a segura: ela
            solta gás, pega fogo e aquece as vizinhas.
          </Status>
        ) : run.peak > 60 ? (
          <Status tone="warn">
            Estabilizou em {fmt(run.peak, '°C')}: acima de 60 °C a célula envelhece rápido, e o BMS
            de boa qualidade corta por temperatura.
          </Status>
        ) : (
          <Status tone="ok">Estabilizou em {fmt(run.peak, '°C')}: tudo bem.</Status>
        )}
        <p className="lw__note">
          Modelo simplificado. A linha tracejada marca a região, perto de 130 °C, em que as reações
          internas passam a dominar numa célula NMC cheia; o número real depende da química e da
          carga.
        </p>
      </div>
    </Frame>
  );
}
