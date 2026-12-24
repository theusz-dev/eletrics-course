/* Lesson 20.4: a day of generation and consumption, the monthly bill and a power cut. */
import { useState } from 'react';
import { FIO_B_SHARE, LOAD, balance, generation, monthlyBill } from './day';
import { Frame, Range, Status, Values } from './Frame';
import { fmt } from './fmt';
import Plot from './Plot';
import { NBSP, formatNumber } from '../m00/formato';

const PSH = 4.74;
const money = (v: number) => `R$${NBSP}${formatNumber(v, 0)}`;

export default function GridDay() {
  const [panels, setPanels] = useState(8);
  const [year, setYear] = useState(2026);
  const [cut, setCut] = useState(false);
  const gen = generation(panels * 0.33, PSH);
  const day = balance(gen);
  const bill = monthlyBill(day.bought * 30, day.injected * 30, year);
  const without = monthlyBill(day.consumed * 30, 0, year);
  const line = (values: readonly number[]) => [
    ...values.map((v, h) => [h, v] as const),
    [24, values[0]!] as const,
  ];

  return (
    <Frame
      title="Um dia da casa ligada à rede"
      lead="A área é a geração dos painéis; a linha escura, o consumo da casa de 300 kWh por mês. Sol de São Paulo."
    >
      <div className="lw__controls lw__controls--cols">
        <Range
          label="Painéis de 330 W"
          value={panels}
          text={String(panels)}
          min={2}
          max={12}
          onChange={setPanels}
        />
        <label className="lw__field">
          Ano da conta
          <select value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {Object.keys(FIO_B_SHARE).map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>
        <label className="lw__check">
          <input type="checkbox" checked={cut} onChange={(e) => setCut(e.target.checked)} />
          Faltou energia na rua
        </label>
      </div>
      <Plot
        series={[
          { points: line(cut ? gen.map(() => 0) : gen), kind: 'area' },
          { points: line(cut ? LOAD.map(() => 0) : LOAD), kind: 'dark' },
        ]}
        xMax={24}
        yMax={3}
        xLabel="Hora do dia"
        yLabel="kWh em cada hora"
        summary={
          cut
            ? 'Sem a rede, o inversor desliga: geração e consumo zerados.'
            : `No dia, os painéis geram ${fmt(day.generated, 'kWh', 1)} e a casa consome ${fmt(day.consumed, 'kWh', 1)}.`
        }
      />
      <div className="lw__output" aria-live="polite">
        {cut ? (
          <Status tone="danger">
            Sem rede, o inversor desliga em instantes (anti-ilhamento), mesmo com sol. A casa fica
            no escuro, a menos que tenha um sistema híbrido com bateria.
          </Status>
        ) : (
          <>
            <Values
              items={[
                ['Usado na hora', fmt(day.self, 'kWh', 1)],
                ['Enviado à rede', fmt(day.injected, 'kWh', 1)],
                ['Puxado da rede', fmt(day.bought, 'kWh', 1)],
              ]}
            />
            <Values
              items={[
                ['Conta do mês sem painéis', money(without)],
                ['Conta do mês com painéis', money(bill)],
              ]}
            />
          </>
        )}
        <p className="lw__note">
          Conta simplificada, com tarifa de exemplo de R$ 1,00 por kWh e Fio B de R$ 0,30, ligação
          bifásica (mínimo de 50 kWh), sem impostos nem iluminação pública.
        </p>
      </div>
    </Frame>
  );
}
