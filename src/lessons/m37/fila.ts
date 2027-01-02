/**
 * Lesson 37.8: a ring buffer of N bytes (N a power of two) with free-running
 * write and read indices, as a UART receive buffer. `count = escrita - leitura`
 * in unsigned arithmetic, the slot is `index & (N - 1)`. Pure, tested.
 */

export interface Ring {
  size: number;
  data: (number | null)[];
  /** Free-running indices, as uint8_t in the C version. */
  escrita: number;
  leitura: number;
  recebidos: number;
  perdidos: number;
  lidos: number[];
}

export function ring(size = 8): Ring {
  if ((size & (size - 1)) !== 0) throw new Error('Tamanho precisa ser potência de 2');
  return {
    size,
    data: Array(size).fill(null),
    escrita: 0,
    leitura: 0,
    recebidos: 0,
    perdidos: 0,
    lidos: [],
  };
}

const u8 = (n: number) => ((n % 256) + 256) % 256;

export function count(r: Ring): number {
  return u8(r.escrita - r.leitura);
}

export const full = (r: Ring) => count(r) === r.size;
export const empty = (r: Ring) => count(r) === 0;

/** The interrupt puts a byte; when full, the new byte is dropped and counted. */
export function push(r: Ring, byte: number): Ring {
  const recebidos = r.recebidos + 1;
  if (full(r)) return { ...r, recebidos, perdidos: r.perdidos + 1 };
  const data = [...r.data];
  data[r.escrita & (r.size - 1)] = byte;
  return { ...r, data, escrita: u8(r.escrita + 1), recebidos };
}

/** The main loop takes a byte, or nothing when empty. */
export function pop(r: Ring): Ring {
  if (empty(r)) return r;
  const i = r.leitura & (r.size - 1);
  const data = [...r.data];
  const b = data[i]!;
  data[i] = null;
  return { ...r, data, leitura: u8(r.leitura + 1), lidos: [...r.lidos, b].slice(-16) };
}

/** Time to fill `size` bytes at `baud` with 10 bits per byte (8N1), in ms. */
export function fillTimeMs(size: number, baud: number): number {
  return (size * 10 * 1000) / baud;
}

export const RING_C = `#define TAM 8u                      /* potência de 2 */

static volatile uint8_t fila[TAM];
static volatile uint8_t escrita;   /* só a interrupção muda */
static volatile uint8_t leitura;   /* só o main muda */
static volatile uint32_t perdidos;

void USART1_IRQHandler(void) {     /* chegou um byte */
    uint8_t b = USART1->DR;
    if ((uint8_t)(escrita - leitura) == TAM) {
        perdidos++;                /* cheia: descarta */
        return;
    }
    fila[escrita & (TAM - 1u)] = b;
    escrita++;
}

bool fila_pegar(uint8_t *b) {      /* chamada no main */
    if (escrita == leitura) {
        return false;              /* vazia */
    }
    *b = fila[leitura & (TAM - 1u)];
    leitura++;
    return true;
}`;
