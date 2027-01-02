/*
 * Lesson 39.7: bring-up of four boards of the same batch, one step at a
 * time, with the bench log the student would write. A step that fails shows
 * what it means; the student fixes it, or moves on anyway and sees what
 * happens. Model in bringup.ts.
 */
import { useId, useState } from 'react';
import {
  PASSOS,
  PLACAS,
  executar,
  queimou,
  registro,
  type PassoId,
  type PlacaId,
  type Resultado,
} from './bringup';
import Palco from '../embarcados/Palco';
import LogSerial from './LogSerial';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m39.css';

interface Estado {
  feitos: { passo: PassoId; r: Resultado }[];
  consertados: PassoId[];
  pendente: Resultado | null;
  perdida: boolean;
}

/** What the bench has on the board at each step. */
const CENA: Partial<Record<PassoId, { probe?: string; cable?: string; legenda: string }>> = {
  inspecao: {
    legenda: 'Gire a placa, aproxime e procure: peças faltando, solda em excesso, LED virado.',
  },
  resistencia: { probe: '3v3', legenda: 'Sem energia: ponta vermelha no 3V3, preta no GND.' },
  energizar: {
    cable: 'fonte',
    legenda: 'Os fios da fonte de bancada entram nos pads de 5 V e de GND.',
  },
  tensoes: {
    probe: 'vdda',
    cable: 'fonte',
    legenda: 'Ponta vermelha no VDDA, preta no terra da placa.',
  },
  swd: { cable: 'swd', legenda: 'A sonda usa o J2: 3V3, SWDIO, SWCLK, NRST e GND.' },
  clock: {
    probe: 'osc',
    cable: 'swd',
    legenda: 'O osciloscópio mede o clock; a ponta fica ao lado do cristal Y1.',
  },
  led: { cable: 'swd', legenda: 'O pisca-pisca entra pela sonda e D1 tem de piscar.' },
  serial: { cable: 'serial', legenda: 'O conversor USB-serial usa o J3: TX, RX e GND.' },
  perifericos: {
    probe: 'sda',
    cable: 'serial',
    legenda: 'O sensor U3 fica no I2C; R3 e R4 são os pull-ups.',
  },
};

const NOVO: Estado = { feitos: [], consertados: [], pendente: null, perdida: false };

export default function BringUpPassoAPasso({ poster }: { poster?: string }) {
  const id = useId();
  const [placa, setPlaca] = useState<PlacaId>('placa-1');
  const [limite, setLimite] = useState(true);
  const [e, setE] = useState<Estado>(NOVO);

  const i = e.feitos.length;
  const passo = PASSOS[i];
  const fim = i >= PASSOS.length;

  const rodar = () => {
    if (!passo) return;
    const r = executar(placa, passo.id, limite, e.consertados);
    const perdida = queimou(placa, passo.id, limite, e.consertados);
    if (r.ok) setE({ ...e, feitos: [...e.feitos, { passo: passo.id, r }], pendente: null });
    else setE({ ...e, pendente: r, perdida });
  };
  const consertar = () => {
    if (!passo || !e.pendente) return;
    // A short found at power-up is fixed at the resistance step.
    const alvo: PassoId = passo.id === 'energizar' ? 'resistencia' : passo.id;
    setE({ ...e, consertados: [...e.consertados, alvo], pendente: null });
  };
  const seguir = () => {
    if (!passo || !e.pendente) return;
    setE({ ...e, feitos: [...e.feitos, { passo: passo.id, r: e.pendente }], pendente: null });
  };

  const cena = passo ? CENA[passo.id] : undefined;
  const defeito = e.perdida
    ? 'queimada'
    : placa === 'placa-2' && !e.consertados.includes('resistencia') && (i > 1 || e.pendente)
      ? 'ponte'
      : placa === 'placa-4' && !e.consertados.includes('perifericos')
        ? 'sem-pullups'
        : 'nenhum';
  const ledOk = e.feitos.some((f) => f.passo === 'led' && f.r.ok);

  const log = e.feitos.map((f) =>
    registro(
      PASSOS.find((p) => p.id === f.passo)!,
      f.r,
    ),
  );
  if (e.pendente && passo) log.push(`!${registro(passo, e.pendente)}`);
  e.consertados.forEach((c) => log.push(`(corrigido: ${PASSOS.find((p) => p.id === c)!.titulo})`));

  return (
    <section className="lw not-prose" aria-labelledby={`${id}-t`}>
      <div className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 className="lw__title" id={`${id}-t`}>
          Bring-up de uma placa nova
        </h3>
        <p className="lw__lead">
          Chegaram quatro placas do primeiro lote. Faça o bring-up de cada uma na ordem, um passo de
          cada vez, e anote tudo. Quando um passo falhar, pare e entenda antes de seguir.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="sensor-board"
          props={{
            probe: cena?.probe ?? 'nenhum',
            cable: cena?.cable ?? 'nenhum',
            fault: defeito,
            led: ledOk ? 1 : 0,
          }}
          label={`${PLACAS[placa].nome} na bancada`}
          description="A placa do sensor em 3D com o que o passo atual usa: pontas de prova, fios da fonte, sonda SWD ou conversor serial. Um defeito que se vê a olho aparece no lugar."
          poster={poster}
          caption={
            e.perdida
              ? 'O regulador queimou e a máscara em volta escureceu.'
              : fim
                ? 'Placa pronta, com D1 aceso pelo firmware.'
                : cena?.legenda
          }
        />
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Placa do lote</span>
            <select
              value={placa}
              onChange={(ev) => {
                setPlaca(ev.target.value as PlacaId);
                setE(NOVO);
              }}
            >
              {(Object.keys(PLACAS) as PlacaId[]).map((k) => (
                <option key={k} value={k}>
                  {PLACAS[k].nome}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={limite}
              onChange={(ev) => setLimite(ev.target.checked)}
            />
            Limite de corrente da fonte em 100 mA
          </label>
        </div>

        <ol className="m39-steps">
          {PASSOS.map((p, k) => {
            const feito = e.feitos[k];
            const estado = feito
              ? feito.r.ok
                ? 'ok'
                : 'falha'
              : k === i
                ? e.pendente
                  ? 'falha'
                  : 'atual'
                : 'futuro';
            return (
              <li key={p.id} data-estado={estado} data-passo={p.id}>
                <span className="m39-steps__icon" aria-hidden="true">
                  {estado === 'ok' ? '✓' : estado === 'falha' ? '✗' : k + 1}
                </span>
                <span>
                  {p.titulo}
                  <small>
                    {feito ? feito.r.leitura : k === i && e.pendente ? e.pendente.leitura : p.como}
                  </small>
                </span>
              </li>
            );
          })}
        </ol>

        {e.perdida ? (
          <p className="lw__status lw__status--danger" aria-live="polite" data-resultado="queimou">
            <span className="lw__status-dot" aria-hidden="true" />
            {e.pendente?.achado} Escolha outra placa, ou esta de novo, com o limite ligado.
          </p>
        ) : e.pendente ? (
          <div className="lw__output" aria-live="polite">
            <p className="lw__status lw__status--warn" data-resultado="falhou">
              <span className="lw__status-dot" aria-hidden="true" />
              {e.pendente.achado}
            </p>
            <div className="m39-chips">
              <button type="button" className="lw__btn lw__btn--primary" onClick={consertar}>
                Corrigir e repetir o passo
              </button>
              <button type="button" className="lw__btn" onClick={seguir}>
                Seguir mesmo assim
              </button>
            </div>
          </div>
        ) : fim ? (
          <p className="lw__status lw__status--ok" aria-live="polite" data-resultado="pronta">
            <span className="lw__status-dot" aria-hidden="true" />
            Bring-up completo: a placa está pronta para o firmware de verdade. Guarde o registro
            junto com o número de série.
          </p>
        ) : (
          <button type="button" className="lw__btn lw__btn--primary" onClick={rodar}>
            Executar: {passo?.titulo}
          </button>
        )}

        <LogSerial
          lines={log.length ? log : ['(o registro do bring-up aparece aqui)']}
          label="Registro do bring-up"
        />
      </div>
    </section>
  );
}
