/* Lesson 25.2: build a pack from cylindrical cells, S in series and P in parallel. */
import { useState } from 'react';
import { SYSTEMS, buildPack, CELLS, type CellFormat } from './cells';
import { Choice, Frame, Range, Status, Values } from './Frame';
import { fmt } from './fmt';

export default function MontarBateria() {
  const [s, setS] = useState(10);
  const [p, setP] = useState(4);
  const [format, setFormat] = useState<CellFormat>('18650');
  const [motor, setMotor] = useState(500);
  const pack = buildPack(s, p, format);
  const system = SYSTEMS.find(([n]) => n === s)?.[1];
  // The controller draws more than the motor rating on hills: peak about twice.
  const peakAmps = (motor * 2) / pack.empty;
  const perCell = peakAmps / p;
  const cellAmps = CELLS[format].amps;

  return (
    <Frame
      title="Monte a bateria"
      lead="Células NMC de 3,6 V nominais. Em série (S) a tensão soma; em paralelo (P) somam a capacidade e a corrente."
    >
      <Choice
        legend="Célula"
        name="formato"
        value={format}
        options={[
          ['18650', `18650: ${fmt(CELLS['18650'].mah, 'mAh')}, ${fmt(CELLS['18650'].amps, 'A')}`],
          ['21700', `21700: ${fmt(CELLS['21700'].mah, 'mAh')}, ${fmt(CELLS['21700'].amps, 'A')}`],
        ]}
        onChange={setFormat}
      />
      <div className="lw__controls lw__controls--cols">
        <Range label="Em série (S)" value={s} text={`${s}S`} min={7} max={20} onChange={setS} />
        <Range label="Em paralelo (P)" value={p} text={`${p}P`} min={1} max={8} onChange={setP} />
        <Range
          label="Motor"
          value={motor}
          text={fmt(motor, 'W')}
          min={250}
          max={2000}
          step={50}
          onChange={setMotor}
        />
      </div>
      <div className="lw__output" aria-live="polite">
        <Values
          items={[
            ['Nominal', fmt(pack.nominal, 'V', 1)],
            ['Cheia / vazia', `${fmt(pack.full, 'V', 1)} / ${fmt(pack.empty, 'V', 0)}`],
            ['Capacidade', fmt(pack.ah, 'Ah', 1)],
            ['Energia', fmt(pack.wh, 'Wh')],
            ['Células', `${pack.cells} (${fmt(pack.kg, 'kg', 2)})`],
            ['Corrente por célula no pico', fmt(perCell, 'A', 1)],
          ]}
        />
        <p className="lw__note">
          {system
            ? `${s}S é o padrão de ${system}.`
            : `${s}S não é um padrão comum: o controlador e o carregador precisam ser da mesma tensão.`}{' '}
          Um pico de cerca do dobro da potência do motor, com a bateria quase vazia, pede{' '}
          {fmt(peakAmps, 'A', 0)}.
        </p>
        {perCell > cellAmps ? (
          <Status tone="danger">
            Cada célula teria de entregar {fmt(perCell, 'A', 1)}, acima dos {fmt(cellAmps, 'A')} que
            ela aguenta: esquenta, a tensão afunda e a vida encurta. Ponha mais células em paralelo.
          </Status>
        ) : perCell > cellAmps * 0.6 ? (
          <Status tone="warn">
            {fmt(perCell, 'A', 1)} por célula é perto do limite de {fmt(cellAmps, 'A')}: funciona,
            mas esquenta e envelhece mais depressa.
          </Status>
        ) : (
          <Status tone="ok">
            {fmt(perCell, 'A', 1)} por célula, com folga para o limite de {fmt(cellAmps, 'A')}.
          </Status>
        )}
      </div>
    </Frame>
  );
}
