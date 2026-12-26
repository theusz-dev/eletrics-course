/*
 * Lesson 32.1: does the model fit the chip? Choose a board and a task and see
 * the memory, the flash and the processor time the model takes.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { BOARDS, TASKS, fits, findBoard, findTask } from './chips';
import '../m00/widget.css';
import './m32.css';

const pct = (x: number) => `${formatNumber(Math.min(x, 9.99) * 100, 0)} %`;
const ms = (s: number) =>
  s >= 1
    ? `${formatNumber(s, 1)} s`
    : `${formatNumber(Math.max(s * 1000, 0.1), s < 0.01 ? 1 : 0)} ms`;

export default function CabeNoChip() {
  const titleId = useId();
  const [boardId, setBoard] = useState('esp32');
  const [taskId, setTask] = useState('palavra');
  const board = findBoard(boardId);
  const task = findTask(taskId);
  const r = fits(board, task);

  const bars = [
    {
      label: 'Memória RAM',
      value: r.ramUse,
      text: `${formatNumber(task.ramKb, 0)} de ${formatNumber(board.ramKb, board.ramKb < 10 ? 1 : 0)} kB`,
    },
    {
      label: 'Memória flash',
      value: r.flashUse,
      text: `${formatNumber(task.flashKb, 0)} de ${formatNumber(board.flashKb, 0)} kB`,
    },
    {
      label: 'Tempo do processador',
      value: r.cpuUse,
      text: `${task.rate} × ${ms(r.time)} por segundo`,
    },
  ];

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">IA no chip</p>
        <h3 className="lw__title" id={titleId}>
          Cabe no microcontrolador?
        </h3>
        <p className="lw__lead">
          Escolha a placa e a tarefa. Os números são típicos de um modelo pequeno, já convertido
          para inteiros de 8 bits.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Placa</span>
            <select value={boardId} onChange={(e) => setBoard(e.target.value)}>
              {BOARDS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Tarefa</span>
            <select value={taskId} onChange={(e) => setTask(e.target.value)}>
              {TASKS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="m32__card">
          <span>
            <strong>O modelo lê:</strong> {task.input}. Faz cerca de{' '}
            {formatNumber(task.mmac, task.mmac < 1 ? 2 : 0)} milhões de multiplicações por resposta,{' '}
            {task.rate} {task.rate === 1 ? 'vez' : 'vezes'} por segundo.
          </span>
        </p>
        <div className="m32__barras">
          {bars.map((b) => (
            <div key={b.label} className="m32__barra">
              <span>
                {b.label}
                <br />
                <small>{b.text}</small>
              </span>
              <span className="m32__barra-trilho" aria-hidden="true">
                <span
                  style={{
                    width: `${Math.min(b.value, 1) * 100}%`,
                    background: b.value > 1 ? '#ff6a4a' : b.value > 0.7 ? '#ffb84a' : undefined,
                  }}
                />
              </span>
              <strong>{pct(b.value)}</strong>
            </div>
          ))}
        </div>
        <div role="status" data-cabe={r.fit}>
          {r.fit === 'cabe' ? (
            <p className="lw__status lw__status--ok">
              <strong>Cabe.</strong> Cada resposta leva {ms(r.time)} e o processador fica{' '}
              {pct(1 - r.cpuUse)} do tempo livre para o resto do programa.
            </p>
          ) : r.fit === 'lento' ? (
            <p className="lw__status lw__status--warn">
              <strong>Cabe na memória, mas é lento demais.</strong> Cada resposta leva {ms(r.time)}{' '}
              e a tarefa precisa de {task.rate} por segundo.
            </p>
          ) : (
            <p className="lw__status lw__status--danger">
              <strong>Não cabe na {r.fit === 'flash' ? 'memória flash' : 'memória RAM'}.</strong> O
              modelo precisa de {formatNumber(r.fit === 'flash' ? task.flashKb : task.ramKb, 0)} kB
              e a placa tem{' '}
              {formatNumber(
                r.fit === 'flash' ? board.flashKb : board.ramKb,
                board.ramKb < 10 ? 1 : 0,
              )}{' '}
              kB livres.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
