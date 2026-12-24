/* Lesson 20.7: opening 10 A in DC and in AC, and the string box. */
import { useState } from 'react';
import { CURRENT, arcVoltage, open } from './arc';
import { Frame, Range, Status, Values } from './Frame';
import { fmt } from './fmt';
import Plot from './Plot';

export default function ArcView() {
  const [volts, setVolts] = useState(340);
  const [speed, setSpeed] = useState(1);
  const dc = open('dc', volts, speed);
  const ac = open('ac', 220, speed);
  const gap = (volts - arcVoltage(0)) / (arcVoltage(1) - arcVoltage(0));
  const off = (t: number | null) => (t === null ? 'não apagou' : fmt(t - 4, 'ms', 1));

  return (
    <Frame
      title="Abrir o circuito: CC contra CA"
      lead={`Contatos abrindo ${CURRENT} A aos 4 ms. A linha de cobre é a corrente contínua; a escura, a alternada de 220 V e 60 Hz. Modelo simplificado do arco.`}
    >
      <div className="lw__controls lw__controls--cols">
        <Range
          label="Tensão contínua da string"
          value={volts}
          text={fmt(volts, 'V')}
          min={24}
          max={600}
          step={4}
          onChange={setVolts}
        />
        <Range
          label="Velocidade dos contatos"
          value={speed}
          text={fmt(speed, 'm/s', 1)}
          min={0.2}
          max={3}
          step={0.2}
          onChange={(v) => setSpeed(Number(v.toFixed(1)))}
        />
      </div>
      <Plot
        series={[
          { points: ac.points, kind: 'dark' },
          { points: dc.points, kind: 'line' },
        ]}
        xMax={100}
        yMin={-16}
        yMax={16}
        xLabel="Tempo (ms)"
        yLabel="Corrente (A)"
        summary={`A corrente alternada apaga ${off(ac.off)} depois de abrir; a contínua de ${fmt(volts, 'V')}, ${off(dc.off)}.`}
      />
      <div className="lw__output" aria-live="polite">
        <Values
          items={[
            ['Arco em CA dura', off(ac.off)],
            ['Arco em CC dura', off(dc.off)],
            ['Abertura que o arco CC exige', fmt(gap, 'mm')],
          ]}
        />
        <Status tone={dc.off !== null && dc.off < 20 ? 'ok' : 'danger'}>
          {dc.off !== null && dc.off < 20
            ? 'Tensão baixa ou contatos rápidos: o arco some depressa.'
            : 'O arco em CC se sustenta por muito tempo, a milhares de graus. Só chave própria para CC abre uma string.'}
        </Status>
      </div>
    </Frame>
  );
}
