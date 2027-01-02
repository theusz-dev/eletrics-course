/*
 * Lesson 51.5: a board with the three read-protection levels facing a
 * debug probe. Raise the level (it never goes down without erasing), try
 * each action and see what the protection closes and what it leaves open.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import {
  ACOES,
  OPCOES_C,
  placaNova,
  tentar,
  type Acao,
  type Placa,
  type Resposta,
} from './protecao';
import Palco from '../embarcados/Palco';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m51.css';

const EFEITO = {
  permitido: { cls: 'lw__status--danger', txt: 'Conseguiu' },
  bloqueado: { cls: 'lw__status--ok', txt: 'Bloqueado' },
  apagado: { cls: 'lw__status--warn', txt: 'Flash apagada' },
} as const;

const LIGADO = {
  nenhuma: 'A placa da fechadura está na bancada, sem nada ligado.',
  swd: 'A sonda está ligada na barra SWD.',
  serial: 'O conversor USB está ligado na serial de fábrica.',
  garra: 'A garra de teste morde a flash externa.',
} as const;

const MOLDURA = {
  permitido: 'vermelha: o chip entregou.',
  bloqueado: 'verde: o chip recusou.',
  apagado: 'laranja: o chip apagou a flash.',
} as const;

export default function SondaNaPlaca({ poster }: { poster?: string }) {
  const titleId = useId();
  const [placa, setPlaca] = useState<Placa>(placaNova);
  const [ultima, setUltima] = useState<{ id: Acao; nome: string; r: Resposta } | null>(null);

  const ferramenta = !ultima
    ? 'nenhuma'
    : ultima.id === 'console'
      ? 'serial'
      : ultima.id === 'flash-externa'
        ? 'garra'
        : 'swd';

  function fazer(id: Acao, nome: string) {
    const r = tentar(placa, id);
    setPlaca(r.placa);
    setUltima({ id, nome, r });
  }

  function subir(n: 1 | 2) {
    setPlaca((p) => ({ ...p, nivel: n }));
    setUltima(null);
  }

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Porta de depuração</p>
        <h3 className="lw__title" id={titleId}>
          A placa diante de uma sonda
        </h3>
        <p className="lw__lead">
          Uma placa da fechadura, uma sonda SWD e uma garra de teste na flash externa. Proteja a
          placa e tente entrar.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="lock-board"
          props={{
            tool: ferramenta,
            outcome: ultima?.r.efeito ?? 'nenhum',
            power: placa.firmware,
          }}
          label="Placa da fechadura"
          description={`${LIGADO[ferramenta]} ${ultima ? `${EFEITO[ultima.r.efeito].txt}.` : ''}`}
          poster={poster}
          caption={
            ultima
              ? `${LIGADO[ferramenta]} Moldura ${MOLDURA[ultima.r.efeito]}`
              : 'Três portas: a barra SWD, a serial de fábrica (FAB) e a flash externa (U2).'
          }
        />
        <div className="emb__tiles">
          <p className={`emb__tile ${placa.nivel === 0 ? 'emb__tile--danger' : 'emb__tile--ok'}`}>
            <span>Proteção de leitura</span>
            <strong data-nivel={placa.nivel}>Nível {placa.nivel}</strong>
          </p>
          <p className={`emb__tile ${placa.firmware ? '' : 'emb__tile--warn'}`}>
            <span>Firmware na flash</span>
            <strong>{placa.firmware ? 'Presente' : 'Apagado'}</strong>
          </p>
        </div>
        <div className="emb__tabs" role="group" aria-label="Proteção">
          <button
            type="button"
            className="lw__btn"
            disabled={placa.nivel >= 1}
            onClick={() => subir(1)}
          >
            Gravar o nível 1
          </button>
          <button
            type="button"
            className="lw__btn"
            disabled={placa.nivel >= 2}
            onClick={() => subir(2)}
          >
            Gravar o nível 2 (permanente)
          </button>
          <button
            type="button"
            className="lw__btn"
            onClick={() => {
              setPlaca((p) => ({
                ...placaNova(),
                console: p.console,
                externaCripto: p.externaCripto,
              }));
              setUltima(null);
            }}
          >
            Pegar outra placa
          </button>
        </div>
        <div className="lw__controls lw__controls--cols">
          <label className="lw__check">
            <input
              type="checkbox"
              checked={placa.console}
              onChange={(e) => setPlaca((p) => ({ ...p, console: e.target.checked }))}
            />
            Firmware com o console de fábrica
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={placa.externaCripto}
              onChange={(e) => setPlaca((p) => ({ ...p, externaCripto: e.target.checked }))}
            />
            Flash externa criptografada
          </label>
        </div>
        <fieldset className="lw__group">
          <legend className="lw__legend">Tentar</legend>
          <div className="emb__tabs">
            {ACOES.map((a) => (
              <button
                key={a.id}
                type="button"
                className="lw__btn"
                onClick={() => fazer(a.id, a.nome)}
              >
                {a.nome}
              </button>
            ))}
          </div>
        </fieldset>
        {ultima ? (
          <>
            <pre className="m51__pre" data-saida>
              {`$ ${ultima.nome.toLowerCase()}\n${ultima.r.saida}`}
            </pre>
            <p
              className={`lw__status ${EFEITO[ultima.r.efeito].cls}`}
              aria-live="polite"
              data-efeito={ultima.r.efeito}
            >
              <span className="lw__status-dot" aria-hidden="true" />
              <strong>{EFEITO[ultima.r.efeito].txt}.</strong>&nbsp;{ultima.r.explicacao}
            </p>
          </>
        ) : (
          <p className="lw__note">Escolha uma tentativa.</p>
        )}
        <CodeListing code={OPCOES_C} label="Gravar o nível 1 nos option bytes, em C" />
      </div>
    </section>
  );
}
