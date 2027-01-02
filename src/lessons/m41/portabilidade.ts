/**
 * Lesson 41.6: the same firmware carried to more boards in three styles:
 * copying the project, #ifdef everywhere, or a board support file behind an
 * interface. Numbers are for a small product: 9 source files, 14 places
 * that depend on the board.
 */

export type Style = 'copia' | 'ifdef' | 'bsp';

export const STYLES: readonly { id: Style; label: string; how: string }[] = [
  {
    id: 'copia',
    label: 'Copiar o projeto',
    how: 'Cada placa tem uma cópia inteira do firmware, ajustada à mão.',
  },
  {
    id: 'ifdef',
    label: '#ifdef espalhado',
    how: 'Um projeto só, com #ifdef PLACA_B em cada lugar que muda.',
  },
  {
    id: 'bsp',
    label: 'Arquivo de placa (BSP)',
    how: 'Tudo o que muda entre placas fica num arquivo por placa, atrás de uma interface.',
  },
];

const FILES = 9;
const PLACES = 14;

export interface Cost {
  /** Source trees to maintain. */
  trees: number;
  /** #if blocks outside the board files. */
  ifdefs: number;
  /** Files opened to add one more board. */
  filesForNewBoard: number;
  /** Copies of a bug fix needed in shared code. */
  fixCopies: number;
  /** Build combinations to test. */
  builds: number;
}

export function cost(style: Style, boards: number): Cost {
  const b = Math.max(1, Math.round(boards));
  switch (style) {
    case 'copia':
      return { trees: b, ifdefs: 0, filesForNewBoard: FILES, fixCopies: b, builds: b };
    case 'ifdef':
      return {
        trees: 1,
        ifdefs: b === 1 ? 0 : PLACES * (b - 1),
        filesForNewBoard: 7,
        fixCopies: 1,
        builds: b,
      };
    case 'bsp':
      return { trees: 1, ifdefs: 0, filesForNewBoard: 1, fixCopies: 1, builds: b };
  }
}

export const BSP_HEADER = `/* bsp.h: a mesma interface para todas as placas */
void       bsp_iniciar(void);
void       bsp_led_status(bool aceso);
bool       bsp_botao(void);
i2c_bus_t *bsp_i2c_sensor(void);
spi_dev_t *bsp_flash(void);`;

export const IFDEF_SAMPLE = `void sinalizar_erro(void) {
#if defined(PLACA_B)
    GPIOB->BSRR = 1u << (3 + 16);   /* LED acende com 0 */
#elif defined(PLACA_C)
    GPIOC->BSRR = 1u << 7;
#else
    GPIOA->BSRR = 1u << 5;
#endif
}`;
