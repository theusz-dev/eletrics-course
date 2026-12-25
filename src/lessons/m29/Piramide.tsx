/*
 * Lesson 29.1: the automation pyramid of a bottling line. The student puts
 * each device in its level and checks.
 */
import { useId, useState } from 'react';
import { Head } from './ui';
import '../m00/widget.css';
import './m29.css';

export type Level = 'campo' | 'controle' | 'supervisao' | 'gestao';

export const LEVELS: { id: Level; label: string; hint: string }[] = [
  { id: 'gestao', label: 'Gestão', hint: 'Pedidos, estoque, custo: horas e dias' },
  { id: 'supervisao', label: 'Supervisão', hint: 'Telas, alarmes, histórico: segundos' },
  { id: 'controle', label: 'Controle', hint: 'Programa da máquina: milissegundos' },
  { id: 'campo', label: 'Campo', hint: 'Sensores e atuadores: o processo em si' },
];

export const DEVICES: { id: string; label: string; level: Level; why: string }[] = [
  {
    id: 'sensor',
    label: 'Sensor óptico que vê a garrafa',
    level: 'campo',
    why: 'Mede o processo: é um olho na máquina.',
  },
  {
    id: 'valvula',
    label: 'Válvula que enche a garrafa',
    level: 'campo',
    why: 'Atua no processo: é uma mão da máquina.',
  },
  { id: 'motor', label: 'Motor da esteira', level: 'campo', why: 'Atuador: move o produto.' },
  {
    id: 'clp',
    label: 'CLP da enchedora',
    level: 'controle',
    why: 'Lê os sensores e decide as saídas a cada varredura.',
  },
  {
    id: 'inversor',
    label: 'Inversor da esteira',
    level: 'controle',
    why: 'Controla a velocidade do motor a partir do comando do CLP.',
  },
  {
    id: 'ihm',
    label: 'IHM no painel da máquina',
    level: 'supervisao',
    why: 'Mostra o estado e os alarmes e recebe comandos do operador.',
  },
  {
    id: 'scada',
    label: 'Supervisório na sala de controle',
    level: 'supervisao',
    why: 'Vê a linha inteira, guarda o histórico e os alarmes.',
  },
  {
    id: 'erp',
    label: 'Sistema de pedidos e estoque',
    level: 'gestao',
    why: 'Planeja o que produzir; não comanda máquina nenhuma.',
  },
];

export default function Piramide() {
  const titleId = useId();
  const [answers, setAnswers] = useState<Record<string, Level | ''>>({});
  const [checked, setChecked] = useState(false);
  const right = DEVICES.filter((d) => answers[d.id] === d.level).length;
  const complete = DEVICES.every((d) => answers[d.id]);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <Head
        id={titleId}
        kicker="Pirâmide da automação"
        title="Quem faz o quê numa linha de envase"
        lead="Coloque cada equipamento no nível em que ele trabalha. Quanto mais baixo o nível, mais rápido e mais perto do processo."
      />
      <div className="lw__body">
        <ol className="m29__piramide" aria-label="Níveis, do topo para a base">
          {LEVELS.map((l, i) => (
            <li key={l.id} style={{ width: `${55 + i * 15}%` }} data-level={l.id}>
              <b>{l.label}</b>
              <small>{l.hint}</small>
              <span className="m29__piramide-itens">
                {DEVICES.filter((d) => answers[d.id] === l.id).map((d) => (
                  <span key={d.id} className="m29__chip">
                    {d.label}
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ol>
        <div className="m29__lista">
          {DEVICES.map((d) => (
            <label key={d.id} className="lw__field">
              <span>{d.label}</span>
              <select
                value={answers[d.id] ?? ''}
                onChange={(e) => {
                  setAnswers({ ...answers, [d.id]: e.target.value as Level | '' });
                  setChecked(false);
                }}
              >
                <option value="">Escolha o nível</option>
                {LEVELS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
              {checked && answers[d.id] && (
                <small className={answers[d.id] === d.level ? 'm29__ok' : 'm29__nok'}>
                  {answers[d.id] === d.level ? 'Certo. ' : 'Ainda não. '}
                  {answers[d.id] === d.level ? d.why : 'Pense no tempo em que ele trabalha.'}
                </small>
              )}
            </label>
          ))}
        </div>
        <div>
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            disabled={!complete}
            onClick={() => setChecked(true)}
          >
            Conferir
          </button>
        </div>
        <div role="status">
          {checked && (
            <p
              className={`lw__status ${right === DEVICES.length ? 'lw__status--ok' : 'lw__status--warn'}`}
              data-acertos={right}
            >
              {right === DEVICES.length
                ? 'Tudo certo: campo mede e atua, controle decide, supervisão mostra e registra, gestão planeja.'
                : `${right} de ${DEVICES.length} no lugar certo.`}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
