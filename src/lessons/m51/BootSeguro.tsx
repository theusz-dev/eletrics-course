/*
 * Lesson 51.3: a secure boot chain. Change the flash like an attacker would,
 * turn secure boot on or off, move the public key between eFuses and flash,
 * and read the boot log: ROM, bootloader, application.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import { VERIFICAR_C, bootar, type Ataque } from './boot';
import Palco from '../embarcados/Palco';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m51.css';

const ATAQUES: readonly { id: Ataque; nome: string }[] = [
  { id: 'nenhum', nome: 'Nada: a flash como saiu da fábrica' },
  { id: 'aplicacao', nome: 'Trocar a aplicação por uma que abre com qualquer código' },
  { id: 'bootloader', nome: 'Trocar também o bootloader por um que não confere nada' },
  { id: 'chave-propria', nome: 'Gravar a própria chave pública e assinar tudo com ela' },
];

const FIM = {
  original: 'A fechadura roda o firmware original.',
  alterado: 'A fechadura roda o firmware do atacante.',
  recusado:
    'O boot para antes de rodar código alterado. A fechadura fica inoperante, mas não abre.',
} as const;

const CENA = {
  original: { open: false, light: 'azul', display: 'OK' },
  alterado: { open: true, light: 'verde', display: '0000' },
  recusado: { open: false, light: 'laranja', display: 'ERRO', keys: false },
} as const;

const LEGENDA = {
  original: 'A fechadura espera o código certo.',
  alterado: 'O atacante digitou 0000, e a porta abriu.',
  recusado: 'Luz laranja, teclado apagado: o bootloader ficou em recuperação.',
} as const;

export default function BootSeguro({ poster }: { poster?: string }) {
  const titleId = useId();
  const [ataque, setAtaque] = useState<Ataque>('aplicacao');
  const [seguro, setSeguro] = useState(false);
  const [chaveEm, setChaveEm] = useState<'efuse' | 'flash'>('efuse');
  const b = bootar(ataque, seguro, chaveEm);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Boot seguro</p>
        <h3 className="lw__title" id={titleId}>
          A cadeia de confiança no boot
        </h3>
        <p className="lw__lead">
          A ROM confere o bootloader, que confere a aplicação. Os resumos SHA-256 abaixo são
          calculados de verdade sobre o conteúdo de cada imagem.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="smart-lock"
          props={CENA[b.resultado]}
          label="Porta com a fechadura"
          description={FIM[b.resultado]}
          poster={poster}
          height={340}
          caption={LEGENDA[b.resultado]}
        />
        <fieldset className="lw__group">
          <legend className="lw__legend">O que o atacante faz na flash</legend>
          <div className="lw__choices lw__choices--stack">
            {ATAQUES.map((a) => (
              <label key={a.id} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-ataque`}
                  checked={ataque === a.id}
                  onChange={() => setAtaque(a.id)}
                />
                {a.nome}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="lw__controls lw__controls--cols">
          <label className="lw__check">
            <input type="checkbox" checked={seguro} onChange={(e) => setSeguro(e.target.checked)} />
            Boot seguro ligado
          </label>
          <fieldset className="lw__group">
            <legend className="lw__legend">Onde a ROM acha a chave pública</legend>
            <div className="lw__choices">
              {(['efuse', 'flash'] as const).map((c) => (
                <label key={c} className="lw__choice">
                  <input
                    type="radio"
                    name={`${titleId}-chave`}
                    checked={chaveEm === c}
                    disabled={!seguro}
                    onChange={() => setChaveEm(c)}
                  />
                  {c === 'efuse' ? 'Nos eFuses' : 'Na flash'}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <ol className="m51__log" aria-label="Registro do boot">
          {b.linhas.map((l, i) => (
            <li key={i} className={l.ok ? '' : 'm51__bad'}>
              <b>[{l.etapa}]</b> {l.texto}
            </li>
          ))}
        </ol>
        <p
          className={`lw__status ${b.resultado === 'alterado' ? 'lw__status--danger' : 'lw__status--ok'}`}
          aria-live="polite"
          data-resultado={b.resultado}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {FIM[b.resultado]}
        </p>
        <CodeListing code={VERIFICAR_C} label="O bootloader conferindo a aplicação, em C" />
      </div>
    </section>
  );
}
