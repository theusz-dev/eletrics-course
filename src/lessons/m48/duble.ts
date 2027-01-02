/**
 * Lesson 48.6: a temperature driver that talks to an I2C bus through an
 * interface, built with a virtual interface or with a template parameter,
 * and tested on the computer with a fake bus that returns scripted bytes.
 * The sensor is in the style of the TMP102 and the LM75: a 12-bit reading,
 * left-aligned in two bytes, 0,0625 °C per step.
 */
import { deSize, type Tamanho } from './medidas';

export type Forma = 'virtual' | 'template';

/** Scripted answers of the fake bus. */
export type Roteiro = 'ok25' | 'neg10' | 'nack';

export const ROTEIROS: readonly { id: Roteiro; nome: string; bytes: readonly number[] | null }[] = [
  { id: 'ok25', nome: '25,00 °C (bytes 0x19 0x00)', bytes: [0x19, 0x00] },
  { id: 'neg10', nome: '−10,00 °C (bytes 0xF6 0x00)', bytes: [0xf6, 0x00] },
  { id: 'nack', nome: 'O sensor não responde (NACK)', bytes: null },
];

/** Temperature in hundredths of a degree, as the driver computes it. */
export function converter(b0: number, b1: number, comDefeito: boolean): number {
  const u = ((b0 << 8) | b1) & 0xffff;
  // the bug: the raw value kept in a uint16_t, so the sign is lost
  const bruto = comDefeito ? u : u >= 0x8000 ? u - 0x10000 : u;
  return Math.trunc(((bruto >> 4) * 625) / 100);
}

export interface Teste {
  nome: string;
  roteiro: Roteiro;
  /** Expected: hundredths of a degree, or null for "ler() returns false". */
  esperado: number | null;
}

export const TESTES: readonly Teste[] = [
  { nome: 'le_25_graus', roteiro: 'ok25', esperado: 2500 },
  { nome: 'le_temperatura_negativa', roteiro: 'neg10', esperado: -1000 },
  { nome: 'nack_vira_erro', roteiro: 'nack', esperado: null },
];

export interface ResultadoTeste {
  nome: string;
  obtido: number | null;
  esperado: number | null;
  passou: boolean;
}

export function rodar(t: Teste, comDefeito: boolean): ResultadoTeste {
  const r = ROTEIROS.find((x) => x.id === t.roteiro)!;
  const obtido = r.bytes ? converter(r.bytes[0]!, r.bytes[1]!, comDefeito) : null;
  return { nome: t.nome, obtido, esperado: t.esperado, passou: obtido === t.esperado };
}

export function rodarTodos(comDefeito: boolean): ResultadoTeste[] {
  return TESTES.map((t) => rodar(t, comDefeito));
}

/** Whole firmware on the board, measured (see medidas.ts). */
export const TAMANHO: Record<Forma, Tamanho> = {
  virtual: deSize(1136, 16, 492),
  template: deSize(1080, 12, 496),
};

/** How ler_centesimos() reaches the bus, from the real disassembly. */
export const CHAMADA: Record<Forma, string> = {
  virtual: `ldr   r3, [r0, #0]     @ this->bus_ -> ponteiro da vtable
ldr   r5, [r3, #0]     @ vtable[0] = endereço de ler()
...
blx   r5               @ chamada indireta`,
  template: `str.w r2, [r3, #1040]  @ I2C->DR = reg  (ler() foi encaixada aqui)
ldr.w r2, [r3, #1040]  @ primeiro byte
ldr.w r3, [r3, #1040]  @ segundo byte`,
};

export const CODIGO: Record<Forma, string> = {
  virtual: `struct BarramentoI2C {                   // a interface
    virtual bool ler(uint8_t end, uint8_t reg,
                     uint8_t *dados, size_t n) = 0;
};

class Termometro {
public:
    explicit Termometro(BarramentoI2C &bus) : bus_(bus) {}
    std::optional<int32_t> centesimos();
private:
    BarramentoI2C &bus_;
};

// na placa:  I2cDoChip i2c;  Termometro t(i2c);
// no teste:  BarramentoFalso bus; Termometro t(bus);`,
  template: `template <typename Barramento>             // qualquer tipo com ler()
class Termometro {
public:
    std::optional<int32_t> centesimos();
private:
    [[no_unique_address]] Barramento bus_;
};

// na placa:  Termometro<I2cDoChip> t;
// no teste:  Termometro<BarramentoFalso> t;`,
};

export const DRIVER = (comDefeito: boolean) => `std::optional<int32_t> centesimos() {
    uint8_t b[2];
    if (!bus_.ler(0x48, 0x00, b, 2)) return std::nullopt;
    ${comDefeito ? 'uint16_t' : 'int16_t '} bruto = (b[0] << 8) | b[1];
    return (bruto >> 4) * 625 / 100;          // 0,0625 °C = 6,25 centésimos
}`;

export const FALSO = `struct BarramentoFalso {                    // o dublê de teste
    std::array<uint8_t, 2> resposta{};
    bool responde = true;
    bool ler(uint8_t, uint8_t, uint8_t *d, size_t n) {
        if (!responde) return false;
        std::copy_n(resposta.begin(), n, d);
        return true;
    }
};`;
