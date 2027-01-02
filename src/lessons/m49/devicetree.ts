/**
 * Lesson 49.2: move the LED of blinky to another pin only through the
 * devicetree overlay. The board already has an LED on P0.13 (active low); the
 * student wired an external LED on P0.17 (anode on the pin, active high).
 * main.c never changes.
 */

export const PINOS = [13, 14, 15, 16, 17, 6, 8] as const;
export type Pino = (typeof PINOS)[number];
export type Nivel = 'GPIO_ACTIVE_HIGH' | 'GPIO_ACTIVE_LOW';

/** Pins already used by something on this board. */
export const OCUPADOS: Partial<Record<Pino, string>> = {
  6: 'TX da serial do console (uart0)',
  8: 'RX da serial do console (uart0)',
};

/** What is physically wired to each pin. */
export const LIGACOES: Partial<Record<Pino, { nome: string; nivel: Nivel }>> = {
  13: { nome: 'LED verde da placa', nivel: 'GPIO_ACTIVE_LOW' },
  17: { nome: 'LED vermelho da protoboard', nivel: 'GPIO_ACTIVE_HIGH' },
};

export interface Config {
  usarOverlay: boolean;
  pino: Pino;
  nivel: Nivel;
  gpio: boolean;
  alias: boolean;
}

export const INICIAL: Config = {
  usarOverlay: false,
  pino: 17,
  nivel: 'GPIO_ACTIVE_LOW',
  gpio: true,
  alias: true,
};

export interface Build {
  ok: boolean;
  /** Build or run message, as the student would see it (shortened). */
  mensagem: string;
  pino?: Pino;
  nivel?: Nivel;
  /** Name of the physical LED that blinks, if any. */
  pisca?: string;
  /** The LED follows "ON" in the log (false: inverted). */
  emFase?: boolean;
  conflito?: string;
}

export function overlayText(c: Config): string {
  if (!c.usarOverlay) return '/* (sem overlay: vale o devicetree da placa) */';
  const alias = c.alias
    ? `    aliases {
        led0 = &led_externo;
    };
`
    : '';
  return `/ {
    leds {
        compatible = "gpio-leds";
        led_externo: led_1 {
            gpios = <&gpio0 ${c.pino} ${c.nivel}>;
            label = "LED da protoboard";
        };
    };
${alias}};`;
}

export function efetivo(c: Config): { pino: Pino; nivel: Nivel } {
  if (c.usarOverlay && c.alias) return { pino: c.pino, nivel: c.nivel };
  return { pino: 13, nivel: 'GPIO_ACTIVE_LOW' };
}

export function compilar(c: Config): Build {
  if (!c.gpio)
    return {
      ok: false,
      mensagem:
        'Erro na ligação: undefined reference to `gpio_pin_configure_dt` ... O driver de GPIO não foi compilado porque CONFIG_GPIO está desligado.',
    };
  const { pino, nivel } = efetivo(c);
  const conflito = OCUPADOS[pino];
  if (conflito)
    return {
      ok: true,
      pino,
      nivel,
      conflito,
      mensagem: `Compilou, mas o P0.${pino} já é o ${conflito}. O LED pisca e o console some: dois donos para o mesmo pino.`,
    };
  const fio = LIGACOES[pino];
  if (!fio)
    return {
      ok: true,
      pino,
      nivel,
      mensagem: `Compilou e o P0.${pino} muda de nível, mas não há nada ligado nele. Nenhum LED pisca.`,
    };
  const emFase = fio.nivel === nivel;
  return {
    ok: true,
    pino,
    nivel,
    pisca: fio.nome,
    emFase,
    mensagem: emFase
      ? `Pisca o ${fio.nome}. O log diz ON quando ele acende.`
      : `Pisca o ${fio.nome}, mas ao contrário: o log diz ON quando ele apaga. A polaridade no devicetree não bate com a ligação.`,
  };
}

/** The macros the build generates in devicetree_generated.h (simplified). */
export function gerado(c: Config): string {
  const { pino, nivel } = efetivo(c);
  const node = c.usarOverlay && c.alias ? 'DT_N_S_leds_S_led_1' : 'DT_N_S_leds_S_led_0';
  return `#define DT_N_ALIAS_led0  ${node}
#define ${node}_P_gpios_IDX_0_VAL_pin    ${pino}
#define ${node}_P_gpios_IDX_0_VAL_flags  ${nivel === 'GPIO_ACTIVE_LOW' ? 1 : 0}`;
}
