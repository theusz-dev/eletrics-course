/** Lesson 18.6: a good washing machine, step by step. */
import { useId } from 'react';
import Lavadora from './Lavadora';
import '../m00/widget.css';
import './m18.css';

export default function CicloLavadora() {
  const id = useId();
  return (
    <section className="lw" aria-labelledby={`${id}-titulo`}>
      <header className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          Um ciclo por dentro
        </h3>
        <p className="lw__lead">
          Acompanhe o que a placa liga em cada etapa e o que ela espera para passar à próxima.
        </p>
      </header>
      <div className="lw__body">
        <Lavadora />
      </div>
    </section>
  );
}
