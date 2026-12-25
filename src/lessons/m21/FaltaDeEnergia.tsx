/*
 * Lesson 21.8: cut the power and break the button, for a magnetic lock and for
 * an electric strike. Logic in fechaduras.ts. `<FaltaDeEnergia client:visible />`.
 */
import { useId, useState } from 'react';
import { PORTA_NORMAL, abrir, type Fechadura, type Porta } from './fechaduras';
import '../m00/widget.css';
import './m21.css';

const CHAVES: [Exclude<keyof Porta, 'fechadura'>, string][] = [
  ['energia', 'Energia da rua'],
  ['bateria', 'Bateria de reserva'],
  ['tag', 'Tag válida no leitor, do lado de fora'],
  ['botao', 'Botão de saída apertado'],
  ['botaoDefeituoso', 'Botão de saída com defeito'],
  ['emergencia', 'Acionador de emergência quebrado'],
];

export default function FaltaDeEnergia() {
  const id = useId();
  const [porta, setPorta] = useState<Porta>(PORTA_NORMAL);
  const e = abrir(porta);

  return (
    <section
      className="lw m21 breakout"
      data-entra={e.entra ? 'sim' : 'nao'}
      data-sai={e.sai ? 'sim' : 'nao'}
      aria-labelledby={`${id}-titulo`}
    >
      <header className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          Acabou a luz
        </h3>
        <p className="lw__lead">Quem entra e quem sai em cada caso?</p>
      </header>
      <div className="lw__body">
        <label className="lw__field">
          <span>Tipo de fechadura</span>
          <select
            value={porta.fechadura}
            onChange={(ev) => setPorta((p) => ({ ...p, fechadura: ev.target.value as Fechadura }))}
          >
            <option value="eletroima">Eletroímã</option>
            <option value="fecho">Fecho elétrico com maçaneta por dentro</option>
          </select>
        </label>
        <div className="lw__controls lw__controls--cols">
          {CHAVES.map(([chave, rotulo]) => (
            <label key={chave} className="lw__check">
              <input
                type="checkbox"
                checked={porta[chave]}
                onChange={(ev) => setPorta((p) => ({ ...p, [chave]: ev.target.checked }))}
              />
              <span>{rotulo}</span>
            </label>
          ))}
        </div>
        <div className={`lw__status lw__status--${e.sai ? 'ok' : 'danger'}`} role="status">
          <span>
            <strong>
              De fora: {e.entra ? 'a porta abre' : 'a porta não abre'}. De dentro:{' '}
              {e.sai ? 'dá para sair' : 'a pessoa fica presa'}.
            </strong>{' '}
            {e.texto}
          </span>
        </div>
      </div>
    </section>
  );
}
