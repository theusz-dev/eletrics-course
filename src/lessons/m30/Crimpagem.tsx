/*
 * Lesson 30.3: crimp both ends of a network cable, wire by wire, and test
 * it like on the bench: an LED tester and the speed the switch shows.
 */
import { useId, useState } from 'react';
import { LADO_A_LADO, T568A, T568B, testCable, WIRES, type Wire } from './crimpagem';
import '../m00/widget.css';
import './m30.css';

const ALL = Object.keys(WIRES) as Wire[];
const DEFECTS: { value: string; label: string; wires: Wire[] }[] = [
  { value: 'nenhum', label: 'Nenhum', wires: [] },
  { value: 'marrom', label: 'Fio marrom rompido no meio', wires: ['m'] },
  { value: 'verde', label: 'Fio verde rompido no meio', wires: ['v'] },
];
const PRESETS: { label: string; wires: Wire[] }[] = [
  { label: 'T568B', wires: T568B },
  { label: 'T568A', wires: T568A },
  { label: 'Cores lado a lado', wires: LADO_A_LADO },
];

function End({
  name,
  wires,
  onChange,
}: {
  name: string;
  wires: Wire[];
  onChange: (w: Wire[]) => void;
}) {
  return (
    <fieldset className="m30__card">
      <legend className="lw__legend">{name}</legend>
      <div className="m30__lista">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            className="lw__btn"
            onClick={() => onChange([...p.wires])}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="m30__pinos">
        {wires.map((w, i) => (
          <label key={i} className="m30__pino">
            <span>{i + 1}</span>
            <span
              className="m30__cor"
              aria-hidden="true"
              style={{
                background: WIRES[w].striped
                  ? `repeating-linear-gradient(45deg, #fff 0 3px, ${WIRES[w].color} 3px 6px)`
                  : WIRES[w].color,
              }}
            />
            <select
              aria-label={`${name}, pino ${i + 1}`}
              value={w}
              onChange={(e) => {
                const next = [...wires];
                next[i] = e.target.value as Wire;
                onChange(next);
              }}
            >
              {ALL.map((x) => (
                <option key={x} value={x}>
                  {WIRES[x].label}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function Crimpagem() {
  const titleId = useId();
  const [end1, setEnd1] = useState<Wire[]>([...LADO_A_LADO]);
  const [end2, setEnd2] = useState<Wire[]>([...LADO_A_LADO]);
  const [defect, setDefect] = useState('nenhum');
  const [tested, setTested] = useState(false);
  const broken = DEFECTS.find((d) => d.value === defect)!.wires;
  const r = testCable(end1, end2, broken);
  const ok = r.verdict === 'direto' || r.verdict === 'cruzado';

  const change = (f: (w: Wire[]) => void) => (w: Wire[]) => {
    f(w);
    setTested(false);
  };

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Bancada de rede</p>
        <h3 className="lw__title" id={titleId}>
          Crimpe e teste o cabo
        </h3>
        <p className="lw__lead">
          Escolha a cor de cada pino nas duas pontas, com a trava do plugue para baixo e os contatos
          virados para você. Depois teste: o testador de LEDs segue cada fio, e o switch mostra a
          velocidade que conseguiu.
        </p>
      </div>
      <div className="lw__body">
        <div className="m30__pontas">
          <End name="Ponta 1" wires={end1} onChange={change(setEnd1)} />
          <End name="Ponta 2" wires={end2} onChange={change(setEnd2)} />
        </div>
        <label className="lw__field">
          <span className="lw__legend">Defeito no meio do cabo</span>
          <select
            value={defect}
            onChange={(e) => {
              setDefect(e.target.value);
              setTested(false);
            }}
          >
            {DEFECTS.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>
        </label>
        <div>
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            onClick={() => setTested(true)}
          >
            Testar o cabo
          </button>
        </div>
        {tested && (
          <div className="m30__card" aria-live="polite">
            <h4>Testador de LEDs: ponta 2</h4>
            <div className="m30__testador" role="img" aria-label={ledLabel(r.map)}>
              {r.map.map((p, i) => (
                <span
                  key={i}
                  className="m30__led"
                  data-aceso={p === null ? 'apagado' : p === i + 1 ? 'ok' : 'errado'}
                >
                  {p === null ? '–' : p}
                </span>
              ))}
            </div>
            <p className="lw__note">
              Em ordem, cada LED da ponta 2 acende junto com o do mesmo número na ponta 1. Laranja:
              chegou em outro pino. Apagado: fio aberto.
            </p>
            <p>
              <strong>Switch:</strong> <span data-velocidade>{r.speed}</span>
            </p>
          </div>
        )}
        <div role="status">
          {tested && (
            <p
              className={`lw__status ${ok ? 'lw__status--ok' : 'lw__status--danger'}`}
              data-veredito={r.verdict}
            >
              {r.message}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function ledLabel(map: (number | null)[]): string {
  return map.map((p, i) => `pino ${i + 1}: ${p === null ? 'apagado' : `chega no ${p}`}`).join('; ');
}
