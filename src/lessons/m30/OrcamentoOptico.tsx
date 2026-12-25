/*
 * Lesson 30.8: add up the losses from the OLT laser to the ONU and see
 * whether the light that is left is enough.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { budget, microwatts, OLT_DBM, OVERLOAD, SENSITIVITY, SPLITTERS, type Link } from './gpon';
import '../m00/widget.css';
import './m30.css';

const STATUS = {
  saturado: {
    cls: 'lw__status--warn',
    text: 'Luz demais: acima de −8 dBm o receptor da ONU satura. Falta divisor ou sobra luz num teste de bancada.',
  },
  bom: { cls: 'lw__status--ok', text: 'Sinal bom, com folga até o limite da ONU.' },
  limite: {
    cls: 'lw__status--warn',
    text: 'Funciona, mas no limite: qualquer sujeira ou dobra derruba a conexão.',
  },
  los: {
    cls: 'lw__status--danger',
    text: 'Abaixo de −28 dBm a ONU não entende a luz: a luz LOS acende em vermelho.',
  },
} as const;

export default function OrcamentoOptico() {
  const titleId = useId();
  const [l, setL] = useState<Link>({
    first: '8',
    second: '8',
    km: 4,
    connectors: 4,
    splices: 4,
    bendDb: 0,
    dirtyDb: 0,
  });
  const b = budget(l);
  const set = (next: Partial<Link>) => setL({ ...l, ...next });
  const st = STATUS[b.status];
  const pon = b.status === 'los' ? 'apagado' : 'verde';

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">GPON</p>
        <h3 className="lw__title" id={titleId}>
          Quanta luz chega na ONU?
        </h3>
        <p className="lw__lead">
          O laser da OLT sai com {formatNumber(OLT_DBM, 0)} dBm. Monte a rede e some as perdas: a
          ONU precisa de pelo menos {formatNumber(SENSITIVITY, 0)} dBm.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Divisor no armário ou na caixa de emenda</span>
            <select value={l.first} onChange={(e) => set({ first: e.target.value })}>
              {Object.entries(SPLITTERS).map(([id, s]) => (
                <option key={id} value={id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Divisor na caixa do poste (CTO)</span>
            <select value={l.second} onChange={(e) => set({ second: e.target.value })}>
              {Object.entries(SPLITTERS).map(([id, s]) => (
                <option key={id} value={id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Distância até a central</span>
            <input
              type="range"
              min={0}
              max={20}
              step={0.5}
              value={l.km}
              onChange={(e) => set({ km: Number(e.target.value) })}
            />
            <output>{formatNumber(l.km, 1)} km</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Conexões com conector</span>
            <input
              type="range"
              min={0}
              max={8}
              step={1}
              value={l.connectors}
              onChange={(e) => set({ connectors: Number(e.target.value) })}
            />
            <output>{l.connectors}</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Emendas por fusão</span>
            <input
              type="range"
              min={0}
              max={12}
              step={1}
              value={l.splices}
              onChange={(e) => set({ splices: Number(e.target.value) })}
            />
            <output>{l.splices}</output>
          </label>
        </div>
        <div className="lw__controls">
          <label className="lw__check">
            <input
              type="checkbox"
              checked={l.bendDb > 0}
              onChange={(e) => set({ bendDb: e.target.checked ? 6 : 0 })}
            />
            Drop dobrado no grampo da fachada (6 dB)
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={l.dirtyDb > 0}
              onChange={(e) => set({ dirtyDb: e.target.checked ? 3 : 0 })}
            />
            Conector sujo na ONU (3 dB)
          </label>
        </div>
        <table className="m30__tabela">
          <tbody>
            <tr>
              <td>Laser da OLT</td>
              <td>+{formatNumber(OLT_DBM, 1)} dBm</td>
            </tr>
            {b.items.map((i) => (
              <tr key={i.label}>
                <td>{i.label}</td>
                <td>−{formatNumber(i.db, 1)} dB</td>
              </tr>
            ))}
            <tr>
              <th>Perda total</th>
              <th data-perda>{formatNumber(b.total, 1)} dB</th>
            </tr>
          </tbody>
        </table>
        <div
          className="m30__onu"
          role="img"
          aria-label={`ONU: luz PON ${pon === 'verde' ? 'acesa' : 'apagada'}, luz LOS ${b.status === 'los' ? 'acesa' : 'apagada'}`}
        >
          <span>ONU</span>
          <span className="m30__onu-led" data-cor="verde">
            POWER
          </span>
          <span className="m30__onu-led" data-cor={pon}>
            PON
          </span>
          <span className="m30__onu-led" data-cor={b.status === 'los' ? 'vermelho' : 'apagado'}>
            LOS
          </span>
        </div>
        <p>
          Chega na ONU:{' '}
          <strong className="m30__visor" data-recebido>
            {formatNumber(b.received, 1)} dBm
          </strong>{' '}
          ({formatNumber(microwatts(b.received), microwatts(b.received) < 10 ? 2 : 0)} µW). Casas
          atendidas por esta porta da OLT: {b.homes}.
        </p>
        <div role="status">
          <p className={`lw__status ${st.cls}`} data-estado={b.status}>
            {st.text} Faixa de trabalho da ONU: de {formatNumber(SENSITIVITY, 0)} a{' '}
            {formatNumber(OVERLOAD, 0)} dBm.
          </p>
        </div>
      </div>
    </section>
  );
}
