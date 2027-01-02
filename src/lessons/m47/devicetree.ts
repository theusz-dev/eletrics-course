/**
 * Lesson 47.6: a TMP102-style temperature sensor on I2C bus 1, described in
 * the device tree. Each option changes the .dts, and `sondar` says what the
 * kernel does with it: whether the I2C device is created, whether a driver
 * binds, and what dmesg and sysfs show. The sensor on the board answers at
 * 0x48 (ADD0 pin to GND). "ti,tmp102" is the compatible string of the
 * mainline Linux driver (drivers/hwmon/tmp102.c, CONFIG_SENSORS_TMP102).
 */

export interface DtConfig {
  barramentoOk: boolean;
  compatible: 'ti,tmp102' | 'ti,tmp-102';
  endereco: 0x48 | 0x49;
  driver: 'y' | 'm' | 'n';
}

export const PADRAO: DtConfig = {
  barramentoOk: false,
  compatible: 'ti,tmp102',
  endereco: 0x48,
  driver: 'y',
};

/** Address where the sensor really answers. */
export const ENDERECO_REAL = 0x48;

const h2 = (n: number) => n.toString(16).padStart(2, '0');

export function dts(c: DtConfig): string {
  return `/* placa-gateway.dts (trecho) */
#include "soc-placa.dtsi"

&i2c1 {
    pinctrl-names = "default";
    pinctrl-0 = <&i2c1_pins>;
    clock-frequency = <100000>;
    status = "${c.barramentoOk ? 'okay' : 'disabled'}";

    temperatura@${h2(c.endereco)} {
        compatible = "${c.compatible}";
        reg = <0x${h2(c.endereco)}>;
    };
};`;
}

export type Estado = 'sem-barramento' | 'sem-driver' | 'nao-responde' | 'funciona';

export interface Sonda {
  estado: Estado;
  dmesg: string[];
  sysI2c: string[];
  hwmon: string | null;
  explica: string;
}

/** Temperature the sensor reads, in millidegrees (what sysfs shows). */
export const TEMP_MC = 25062;

export function sondar(c: DtConfig): Sonda {
  const dev = `1-00${h2(c.endereco)}`;
  if (!c.barramentoOk)
    return {
      estado: 'sem-barramento',
      dmesg: [],
      sysI2c: ['i2c-0'],
      hwmon: null,
      explica:
        'Com status = "disabled", o kernel ignora o nó i2c1 e tudo o que está dentro dele. O controlador nem é iniciado, então não existe i2c-1 nem /dev/i2c-1. O .dtsi do processador deixa quase tudo desligado; a placa liga o que usa.',
    };
  const base = ['i2c-0', 'i2c-1', dev];
  const semDriver = c.compatible !== 'ti,tmp102' || c.driver === 'n';
  if (semDriver)
    return {
      estado: 'sem-driver',
      dmesg: [],
      sysI2c: base,
      hwmon: null,
      explica:
        c.driver === 'n'
          ? `O dispositivo ${dev} foi criado, mas o driver não foi compilado (CONFIG_SENSORS_TMP102 não está marcado). Nenhum driver se oferece para ele, e o kernel não reclama: só não aparece o sensor.`
          : `O dispositivo ${dev} foi criado, mas nenhum driver declara o compatible "${c.compatible}". Um hífen a mais basta para o kernel não casar o nó com o driver, e nada aparece no dmesg.`,
    };
  if (c.endereco !== ENDERECO_REAL)
    return {
      estado: 'nao-responde',
      dmesg: [
        `[    2.418331] tmp102 ${dev}: error reading config register`,
        `[    2.418402] tmp102: probe of ${dev} failed with error -121`,
      ],
      sysI2c: base,
      hwmon: null,
      explica:
        'O driver casou e tentou ler o sensor, mas ninguém respondeu no endereço 0x49 (o sensor está em 0x48). O erro -121 é EREMOTEIO: o chip não deu ACK. Aqui o problema está na descrição do hardware ou na ligação, não no driver.',
    };
  return {
    estado: 'funciona',
    dmesg:
      c.driver === 'm' ? ['[    3.002147] (o udev carregou o módulo tmp102 pelo modalias)'] : [],
    sysI2c: base,
    hwmon: 'tmp102',
    explica: `O nó existe, o barramento está ligado, o compatible casa com o driver e o sensor respondeu. O driver registrou um sensor hwmon: cat /sys/class/hwmon/hwmon0/temp1_input mostra ${TEMP_MC}, em milésimos de grau.`,
  };
}
