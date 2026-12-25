/* Lesson 20.9: from the bill to the list of materials, with the house in 3D. */
import { useState } from 'react';
import Viewer from '../../three/core/Viewer';
import { Frame, Range, Status, Values } from './Frame';
import { fmt } from './fmt';
import { PANEL_WATTS, plan, type PlanInput } from './planner';
import { CITIES, FACINGS } from './sol';

export default function Planner() {
  const [input, setInput] = useState<PlanInput>({
    city: 'sao-paulo',
    facing: 0,
    tilt: 20,
    monthly: 300,
    connection: 'bi',
  });
  const set = (over: Partial<PlanInput>) => setInput({ ...input, ...over });
  const r = plan(input);
  const city = CITIES.find((c) => c.id === input.city)!;

  return (
    <Frame title="Planejador da casa" lead="Preencha com os dados da sua conta e do seu telhado.">
      <div className="lw__controls lw__controls--cols">
        <label className="lw__field">
          Cidade
          <select value={input.city} onChange={(e) => set({ city: e.target.value })}>
            {CITIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="lw__field">
          Telhado voltado para
          <select value={input.facing} onChange={(e) => set({ facing: Number(e.target.value) })}>
            {FACINGS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
        <label className="lw__field">
          Ligação
          <select
            value={input.connection}
            onChange={(e) => set({ connection: e.target.value as PlanInput['connection'] })}
          >
            <option value="mono">Monofásica</option>
            <option value="bi">Bifásica</option>
            <option value="tri">Trifásica</option>
          </select>
        </label>
        <Range
          label="Consumo médio"
          value={input.monthly}
          text={fmt(input.monthly, 'kWh/mês')}
          min={100}
          max={1000}
          step={50}
          onChange={(monthly) => set({ monthly })}
        />
        <Range
          label="Inclinação do telhado"
          value={input.tilt}
          text={fmt(input.tilt, '°')}
          min={5}
          max={35}
          step={5}
          onChange={(tilt) => set({ tilt })}
        />
      </div>
      <Viewer
        part="scene-solar-house"
        props={{
          latitude: city.latitude,
          month: 6,
          hour: 12,
          facing: input.facing,
          tilt: input.tilt,
          panels: Math.min(10, r.panels),
          tank: false,
        }}
        height={380}
        label="Casa com os painéis do plano"
        description={`Casa em ${city.name} com ${Math.min(10, r.panels)} painéis.`}
      />
      <div className="lw__output" aria-live="polite">
        <Values
          items={[
            ['Painéis', `${r.panels} de ${PANEL_WATTS} W`],
            ['Potência', fmt(r.kwp, 'kWp', 2)],
            ['Geração por ano', fmt(r.yearly, 'kWh')],
            ['Área de telhado', fmt(r.area, 'm²')],
          ]}
        />
        {r.panels > 10 && (
          <p className="lw__note">A figura mostra 10 painéis; o plano pede {r.panels}.</p>
        )}
        <Status tone={r.fits ? 'ok' : 'warn'}>
          {r.fits
            ? `Lista: ${r.panels} painéis, inversor de ${fmt(r.inverter, 'kW', r.inverter % 1 ? 1 : 0)}, ${r.strings.length === 1 ? 'uma string' : `${r.strings.length} strings`} de ${r.strings.join(' e ')} painéis, proteção CC e CA, estruturas, cabos solares e aterramento.`
            : 'Este tamanho não cabe no inversor de exemplo de duas entradas: peça um projeto com outro inversor.'}
        </Status>
      </div>
    </Frame>
  );
}
