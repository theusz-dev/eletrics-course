/* Lesson 20.6: four cells in series, one unbalanced, with and without BMS. */
import { useState } from 'react';
import Viewer from '../../three/core/Viewer';
import { CELL_MAX, CELL_MIN, balanceCells, cellVoltage, cycle, type Pack } from './bms';
import { Frame, Status, Values } from './Frame';
import { fmt } from './fmt';

const START = [0.5, 0.5, 0.65, 0.5];

export default function CellBalance() {
  const [bms, setBms] = useState(true);
  const [pack, setPack] = useState<Pack>({ soc: START, stop: null });
  const volts = pack.soc.map(cellVoltage);
  const total = volts.reduce((a, b) => a + b, 0);
  const over = volts.some((v) => v > CELL_MAX + 0.02);
  const under = volts.some((v) => v < CELL_MIN - 0.02);
  const mean = pack.soc.reduce((a, b) => a + b, 0) / 4;

  return (
    <Frame
      title="Uma célula adiantada no banco"
      lead="Quatro células LiFePO4 em série (12,8 V). A célula 3 começa com mais carga que as outras."
    >
      <Viewer
        part="lithium-pack"
        props={{
          charge: Math.min(100, Math.max(0, Math.round((mean * 100) / 5) * 5)),
          tripped: pack.stop === 'bms',
        }}
        height={340}
        label="Modelo 3D de um banco de lítio com BMS"
        description="Quatro células prismáticas em série com a placa BMS."
      />
      <div className="lw__controls lw__controls--cols">
        <label className="lw__check">
          <input
            type="checkbox"
            checked={bms}
            onChange={(e) => {
              setBms(e.target.checked);
              setPack({ soc: START, stop: null });
            }}
          />
          Com BMS
        </label>
      </div>
      <div className="solar__buttons">
        <button
          type="button"
          className="lw__btn lw__btn--primary"
          onClick={() => setPack(cycle(pack.soc, true, bms))}
        >
          Carregar
        </button>
        <button
          type="button"
          className="lw__btn"
          onClick={() => setPack(cycle(pack.soc, false, bms))}
        >
          Descarregar
        </button>
        <button
          type="button"
          className="lw__btn"
          disabled={!bms}
          onClick={() => setPack({ soc: balanceCells(pack.soc), stop: null })}
        >
          Balancear
        </button>
        <button
          type="button"
          className="lw__btn"
          onClick={() => setPack({ soc: START, stop: null })}
        >
          Recomeçar
        </button>
      </div>
      <div className="solar__cells">
        {pack.soc.map((s, i) => (
          <div key={i}>
            <div className="solar__cell" aria-hidden="true">
              <div
                className="solar__fill"
                style={{ height: `${Math.min(100, Math.max(0, s * 100))}%` }}
              />
            </div>
            <p className="num">{fmt(volts[i]!, 'V', 2)}</p>
            <p className="lw__note">Célula {i + 1}</p>
          </div>
        ))}
      </div>
      <div className="lw__output" aria-live="polite">
        <Values items={[['Tensão do banco', fmt(total, 'V', 2)]]} />
        {over ? (
          <Status tone="danger">
            Uma célula passou de {fmt(CELL_MAX, 'V', 2)}, embora o banco pareça normal: ela se
            degrada e pode falhar.
          </Status>
        ) : under ? (
          <Status tone="danger">
            Uma célula caiu abaixo de {fmt(CELL_MIN, 'V', 1)}: dano permanente.
          </Status>
        ) : pack.stop === 'bms' ? (
          <Status tone="warn">O BMS cortou na primeira célula que chegou ao limite.</Status>
        ) : (
          <Status tone="ok">Todas as células dentro dos limites.</Status>
        )}
      </div>
    </Frame>
  );
}
