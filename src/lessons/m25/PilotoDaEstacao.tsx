/* Lesson 25.7: the PWM on the control pilot, the cable code and the on-board charger. */
import { useState } from 'react';
import { Choice, Frame, Range, Status, Values } from './Frame';
import Plot from './Plot';
import { fmt } from './fmt';
import { STATES, dutyToAmps, session, type PilotState } from './pilot';

type Onboard = '3.7' | '7.4' | '11';

const ONBOARD: Record<Onboard, { kw: number; phases: 1 | 3; label: string }> = {
  '3.7': { kw: 3.7, phases: 1, label: '3,7 kW monofásico' },
  '7.4': { kw: 7.4, phases: 1, label: '7,4 kW monofásico' },
  '11': { kw: 11, phases: 3, label: '11 kW trifásico' },
};

function wave(duty: number, high: number): [number, number][] {
  // Two periods of 1 ms: high for duty, then −12 V.
  const pts: [number, number][] = [];
  for (const k of [0, 1]) {
    pts.push([k, high], [k + duty, high], [k + duty, -12], [k + 1, -12]);
  }
  return pts;
}

export default function PilotoDaEstacao() {
  const [state, setState] = useState<PilotState>('C');
  const [duty, setDuty] = useState(53);
  const [cable, setCable] = useState<'20' | '32'>('32');
  const [onboard, setOnboard] = useState<Onboard>('7.4');
  const offer = dutyToAmps(duty / 100) ?? 0;
  const car = ONBOARD[onboard];
  const s = session({
    duty: duty / 100,
    cableAmps: Number(cable),
    onboardKw: car.kw,
    phases: car.phases,
    kwh: 30,
  });
  const charging = state === 'C';
  const high = STATES[state].volts;

  return (
    <Frame
      title="O que a estação diz ao carro"
      lead="A estação manda uma onda quadrada de 1.000 Hz no fio piloto. O nível alto diz em que estado o carro está; a largura do pulso diz quanta corrente ele pode puxar."
    >
      <Choice
        legend="Estado"
        name="estado"
        value={state}
        options={[
          ['A', 'A: cabo solto'],
          ['B', 'B: carro ligado'],
          ['C', 'C: carro pede carga'],
        ]}
        onChange={setState}
      />
      <Range
        label="Largura do pulso (ciclo de trabalho)"
        value={duty}
        text={`${duty} % → ${fmt(offer, 'A', 0)}`}
        min={10}
        max={85}
        onChange={setDuty}
      />
      <Plot
        series={[
          {
            points:
              state === 'A'
                ? [
                    [0, 12],
                    [2, 12],
                  ]
                : wave(duty / 100, high),
            kind: 'a',
          },
        ]}
        xMax={2}
        yMin={-14}
        yMax={14}
        xLabel="Tempo (ms)"
        yLabel="Fio piloto (V)"
        summary={
          state === 'A'
            ? 'Com o cabo solto, a estação deixa o fio piloto em 12 V contínuos.'
            : `Onda quadrada entre ${fmt(high, 'V')} e −12 V, alta durante ${duty} % do período.`
        }
      />
      <div className="lw__controls lw__controls--cols">
        <Choice
          legend="Cabo (código no plugue)"
          name="cabo"
          value={cable}
          options={[
            ['20', '20 A (680 Ω)'],
            ['32', '32 A (220 Ω)'],
          ]}
          onChange={setCable}
        />
        <Choice
          legend="Carregador de bordo do carro"
          name="bordo"
          value={onboard}
          options={(Object.keys(ONBOARD) as Onboard[]).map((k) => [k, ONBOARD[k].label] as const)}
          onChange={setOnboard}
        />
      </div>
      <div className="lw__output" aria-live="polite">
        <Values
          items={[
            ['Nível alto', fmt(high, 'V')],
            ['Oferta da estação', fmt(offer, 'A', 0)],
            ['Corrente puxada', charging ? fmt(s.amps, 'A', 1) : '0 A'],
            ['Potência', charging ? fmt(s.kw, 'kW', 1) : '0 kW'],
            ['30 kWh levam', charging ? fmt(s.hours, 'h', 1) : '–'],
          ]}
        />
        {!charging ? (
          <Status tone="warn">{STATES[state].text}. O cabo continua sem tensão.</Status>
        ) : (
          <Status tone="ok">
            Quem limita agora:{' '}
            {s.limit === 'estacao'
              ? 'a oferta da estação'
              : s.limit === 'cabo'
                ? 'o cabo'
                : 'o carregador de bordo do carro'}
            .
          </Status>
        )}
      </div>
    </Frame>
  );
}
