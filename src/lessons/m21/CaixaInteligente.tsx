/*
 * Lesson 21.4: choose the wire on each terminal of a smart relay and read the
 * consequence. Logic in caixa.ts. `<CaixaInteligente client:visible />`.
 */
import { useId, useState } from 'react';
import { FIOS, avaliarCaixa, type Fio, type Ligacao, type Modelo } from './caixa';
import '../m00/widget.css';
import './m21.css';

const INICIO: Ligacao = { modelo: 'com-neutro', l: 'nada', n: 'nada', saida: 'nada' };

const STATUS = {
  funciona: ['Ligação correta', 'ok'],
  fantasma: ['Funciona com ressalvas', 'warn'],
  parada: ['Não funciona', 'warn'],
  perigosa: ['Perigosa', 'danger'],
  curto: ['Curto-circuito', 'danger'],
} as const;

export default function CaixaInteligente() {
  const id = useId();
  const [ligacao, setLigacao] = useState<Ligacao>(INICIO);
  const [temNeutro, setTemNeutro] = useState(true);
  const { situacao, texto } = avaliarCaixa(ligacao);
  const [titulo, tom] = STATUS[situacao];
  const fios = (Object.keys(FIOS) as Fio[]).filter((f) => temNeutro || f !== 'neutro');
  const bornes: ['l' | 'n' | 'saida', string][] =
    ligacao.modelo === 'com-neutro'
      ? [
          ['l', 'Borne L'],
          ['n', 'Borne N'],
          ['saida', 'Borne de saída'],
        ]
      : [
          ['l', 'Borne L'],
          ['saida', 'Borne de saída'],
        ];

  return (
    <section className="lw m21 breakout" data-situacao={situacao} aria-labelledby={`${id}-titulo`}>
      <header className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          O relé na caixa 4×2
        </h3>
        <p className="lw__lead">Aqui o erro não queima nada. Na parede, queima.</p>
      </header>
      <div className="lw__body">
        <label className="lw__field">
          <span>Modelo do relé</span>
          <select
            value={ligacao.modelo}
            onChange={(e) => setLigacao({ ...INICIO, modelo: e.target.value as Modelo })}
          >
            <option value="com-neutro">Com neutro (bornes L, N e saída)</option>
            <option value="sem-neutro">Sem neutro (bornes L e saída)</option>
          </select>
        </label>
        <label className="lw__check">
          <input
            type="checkbox"
            checked={temNeutro}
            onChange={(e) => {
              setTemNeutro(e.target.checked);
              setLigacao({ ...INICIO, modelo: ligacao.modelo });
            }}
          />
          <span>A caixa tem fio neutro</span>
        </label>
        <div className="lw__controls lw__controls--cols">
          {bornes.map(([borne, rotulo]) => (
            <label key={borne} className="lw__field">
              <span>{rotulo}</span>
              <select
                value={ligacao[borne]}
                onChange={(e) => setLigacao((x) => ({ ...x, [borne]: e.target.value as Fio }))}
              >
                {fios.map((f) => (
                  <option key={f} value={f}>
                    {FIOS[f]}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <div className={`lw__status lw__status--${tom}`} role="status">
          <span>
            <strong>{titulo}.</strong> {texto}
          </span>
        </div>
      </div>
    </section>
  );
}
