/* Lesson 25.1: resting voltage of NMC, LFP and LTO cells against the charge. */
import { useState } from 'react';
import { CHEMISTRIES, restVoltage, type Chemistry } from './cells';
import { Frame, Range, Values } from './Frame';
import Plot from './Plot';
import { fmt } from './fmt';

const ORDER: readonly [Chemistry, 'a' | 'b' | 'c'][] = [
  ['nmc', 'a'],
  ['lfp', 'b'],
  ['lto', 'c'],
];

const curve = (chem: Chemistry) =>
  Array.from({ length: 41 }, (_, i) => [i * 2.5, restVoltage(chem, i / 40)] as const);

export default function CurvasDeCelula() {
  const [soc, setSoc] = useState(50);
  const s = soc / 100;
  return (
    <Frame
      title="A tensão conta quanto falta?"
      lead="Tensão de repouso de uma célula de cada química, da vazia à cheia (valores típicos, medidos sem corrente)."
    >
      <Range
        label="Carga da célula"
        value={soc}
        text={`${soc} %`}
        min={0}
        max={100}
        step={5}
        onChange={setSoc}
      />
      <Plot
        series={ORDER.map(([chem, kind]) => ({
          points: curve(chem),
          kind,
          name: CHEMISTRIES[chem].name,
        }))}
        xMax={100}
        yMin={1.5}
        yMax={4.3}
        xLabel="Carga (%)"
        yLabel="Tensão (V)"
        dot={[soc, restVoltage('nmc', s)]}
        summary={`Curvas de tensão por carga. Com ${soc} % de carga, NMC ${fmt(restVoltage('nmc', s), 'V', 2)}, LFP ${fmt(restVoltage('lfp', s), 'V', 2)}, LTO ${fmt(restVoltage('lto', s), 'V', 2)}.`}
      />
      <div className="lw__output" aria-live="polite">
        <Values
          items={ORDER.map(([chem]) => [chem.toUpperCase(), fmt(restVoltage(chem, s), 'V', 2)])}
        />
        <p className="lw__note">
          Entre 20 e 80 % a tensão da NMC muda{' '}
          {fmt(restVoltage('nmc', 0.8) - restVoltage('nmc', 0.2), 'V', 2)}; a da LFP, só{' '}
          {fmt(restVoltage('lfp', 0.8) - restVoltage('lfp', 0.2), 'V', 2)}.
        </p>
      </div>
    </Frame>
  );
}
