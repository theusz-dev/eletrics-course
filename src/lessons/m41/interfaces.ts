/**
 * Lesson 41.5: a sensor interface in C (a struct of function pointers) with
 * three implementations. The thermostat code is the same for all three; only
 * the line in main.c that picks the implementation changes.
 */

export type Impl = 'real' | 'simulado' | 'falhando';

export const IMPLS: readonly { id: Impl; label: string; where: string; line: string }[] = [
  {
    id: 'real',
    label: 'Sensor real (I2C)',
    where: 'Só roda na placa.',
    line: 'sensor_t *s = sht_criar(&i2c1, 0x44);',
  },
  {
    id: 'simulado',
    label: 'Sensor simulado (rampa)',
    where: 'Roda na placa e no computador.',
    line: 'sensor_t *s = sim_criar_rampa(1800, 60);',
  },
  {
    id: 'falhando',
    label: 'Sensor que falha',
    where: 'Roda no computador, para testar o caminho de erro.',
    line: 'sensor_t *s = sim_criar_falha(SENSOR_ERRO_NACK);',
  },
];

export const APP_CODE = `/* termostato.c: igual para as três implementações */
void termostato_passo(termostato_t *t) {
    int16_t c;
    if (t->sensor->ler(t->sensor->ctx, &c) != SENSOR_OK) {
        t->falhas++;
        if (t->falhas >= 3) aquecedor(false);   /* estado seguro */
        return;
    }
    t->falhas = 0;
    if (c < t->alvo - 50) aquecedor(true);
    if (c > t->alvo + 50) aquecedor(false);
}`;

export interface Tick {
  reading: string;
  heater: boolean;
  failures: number;
}

/** Six steps of the thermostat, target 20,00 °C, hysteresis 0,50 °C. */
export function run(
  impl: Impl,
  realReadings: readonly number[] = [1920, 1940, 1985, 2030, 2060, 2040],
): Tick[] {
  const target = 2000;
  let heater = true; // the room starts cold: heater on
  let failures = 0;
  const out: Tick[] = [];
  for (let k = 0; k < 6; k++) {
    let c: number | null;
    if (impl === 'real') c = realReadings[k]!;
    else if (impl === 'simulado') c = 1800 + 60 * k;
    else c = null;
    if (c === null) {
      failures++;
      if (failures >= 3) heater = false;
      out.push({ reading: 'ERRO_NACK', heater, failures });
      continue;
    }
    failures = 0;
    if (c < target - 50) heater = true;
    if (c > target + 50) heater = false;
    out.push({ reading: (c / 100).toFixed(2).replace('.', ',') + ' °C', heater, failures });
  }
  return out;
}
