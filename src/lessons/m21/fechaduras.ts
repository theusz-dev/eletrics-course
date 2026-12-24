/**
 * Lesson 21.8: what a door does when the power fails, for each kind of lock.
 */
export type Fechadura = 'eletroima' | 'fecho';

export interface Porta {
  fechadura: Fechadura;
  energia: boolean;
  bateria: boolean;
  /** The exit button inside is pressed. */
  botao: boolean;
  /** The exit button is broken (does nothing). */
  botaoDefeituoso: boolean;
  /** The emergency break-glass inside was used: it cuts the lock's supply. */
  emergencia: boolean;
  /** A valid tag is at the reader outside. */
  tag: boolean;
}

export const PORTA_NORMAL: Porta = {
  fechadura: 'eletroima',
  energia: true,
  bateria: false,
  botao: false,
  botaoDefeituoso: false,
  emergencia: false,
  tag: false,
};

export interface Estado {
  /** The controller has power. */
  alimentada: boolean;
  /** Someone outside can open the door. */
  entra: boolean;
  /** Someone inside can get out. */
  sai: boolean;
  texto: string;
}

export function abrir(p: Porta): Estado {
  const alimentada = p.energia || p.bateria;
  const botao = p.botao && !p.botaoDefeituoso;
  if (p.fechadura === 'eletroima') {
    // Holds only while current flows: any cut releases the door.
    const presa = alimentada && !p.emergencia && !botao && !(p.tag && alimentada);
    return {
      alimentada,
      entra: !presa,
      sai: !presa,
      texto: presa
        ? 'O eletroímã está energizado e segura a porta. Para sair é preciso o botão ou a emergência.'
        : 'Sem corrente no eletroímã, a porta está solta.',
    };
  }
  // Electric strike: needs a pulse to open; the handle inside is mechanical.
  const pulso = alimentada && !p.emergencia && (p.tag || botao);
  return {
    alimentada,
    entra: pulso,
    sai: true,
    texto: pulso
      ? 'O fecho recebe o pulso e solta a lingueta.'
      : 'O fecho continua travado por fora. Por dentro, a maçaneta abre a porta sem energia.',
  };
}

/** Hours a battery holds the system: only part of its capacity is usable. */
export const autonomia = (ah: number, correnteA: number, aproveitamento = 0.6) =>
  (ah * aproveitamento) / correnteA;
