/*
 * Lesson 29.9: the alarm page of a bottling line right after it stopped.
 * Sorted by priority, the cause hides at the bottom; sorted by time it is
 * the first one.
 */
import { useId, useState } from 'react';
import { ALARMS, sortAlarms, stamp, type Priority } from './oee';
import { Choices, Head } from './ui';
import '../m00/widget.css';
import './m29.css';

const PRIORITY: Record<Priority, string> = { alta: 'Alta', media: 'Média', baixa: 'Baixa' };

export default function AlarmesDaLinha() {
  const titleId = useId();
  const [by, setBy] = useState<'prioridade' | 'tempo'>('prioridade');
  const [acked, setAcked] = useState<ReadonlySet<string>>(new Set());
  const [guess, setGuess] = useState('');
  const [checked, setChecked] = useState(false);
  const list = sortAlarms(ALARMS, by);
  const cause = ALARMS.find((a) => a.cause)!;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <Head
        id={titleId}
        kicker="IHM e alarmes"
        title="A linha parou às 14:32"
        lead="A tela de alarmes da IHM encheu de uma vez. Ache o alarme que começou tudo, antes de rearmar qualquer coisa."
      />
      <div className="lw__body">
        <Choices
          legend="Ordenar por"
          value={by}
          options={[
            { value: 'prioridade', label: 'Prioridade' },
            { value: 'tempo', label: 'Hora (com milissegundos)' },
          ]}
          onChange={setBy}
        />
        <table className="m29__tabela m29__alarmes">
          <caption className="lw__sr">Alarmes ativos</caption>
          <thead>
            <tr>
              <th scope="col">Hora</th>
              <th scope="col">Prioridade</th>
              <th scope="col">Mensagem</th>
              <th scope="col">Reconhecer</th>
            </tr>
          </thead>
          <tbody>
            {list.map((a) => (
              <tr
                key={a.id}
                data-prioridade={a.priority}
                data-reconhecido={acked.has(a.id) ? 'true' : undefined}
              >
                <td className="m29__mono">{stamp(a.at)}</td>
                <td>{PRIORITY[a.priority]}</td>
                <td>{a.text}</td>
                <td>
                  <button
                    type="button"
                    className="lw__btn"
                    disabled={acked.has(a.id)}
                    aria-label={`${acked.has(a.id) ? 'Visto' : 'Ok'}: reconhecer ${a.text}`}
                    onClick={() => setAcked(new Set([...acked, a.id]))}
                  >
                    {acked.has(a.id) ? 'Visto' : 'Ok'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <label className="lw__field">
          <span className="lw__legend">Qual alarme é a causa da parada?</span>
          <select
            value={guess}
            onChange={(e) => {
              setGuess(e.target.value);
              setChecked(false);
            }}
          >
            <option value="">Escolha</option>
            {ALARMS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.text}
              </option>
            ))}
          </select>
        </label>
        <div>
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            disabled={!guess}
            onClick={() => setChecked(true)}
          >
            Conferir
          </button>
        </div>
        <div role="status">
          {checked &&
            (guess === cause.id ? (
              <p className="lw__status lw__status--ok">
                <strong>Isso.</strong> Uma garrafa tombou e travou a esteira 1 (sensor de acúmulo
                ocupado às 01,204 s). Um milissegundo depois o motor forçou, o inversor desarmou por
                sobrecorrente, e todo o resto é consequência: a enchedora ficou sem garrafa, a
                rotuladora ficou vazia. Rearmar o inversor sem tirar a garrafa só repete a falha.
              </p>
            ) : (
              <p className="lw__status lw__status--danger">
                Esse é consequência de outro. Ordene por hora e olhe o primeiro, mesmo que tenha
                prioridade baixa.
              </p>
            ))}
        </div>
      </div>
    </section>
  );
}
