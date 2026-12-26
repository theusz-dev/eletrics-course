/**
 * Lesson 30.4: what happens when a PoE source meets a device. A standard
 * (IEEE 802.3af/at) switch first looks for the 25 kΩ signature with a few
 * volts and only then turns on the 44 V to 57 V; a passive injector puts
 * its voltage on the cable all the time, whoever is on the other end.
 */

export type Source = 'ativo' | 'passivo24' | 'passivo48';
export type Device = 'camera-poe' | 'ap-24v' | 'notebook';

export const SOURCES: Record<Source, string> = {
  ativo: 'Switch PoE padrão (802.3af/at)',
  passivo24: 'Injetor passivo de 24 V',
  passivo48: 'Injetor passivo de 48 V',
};

export const DEVICES: Record<Device, string> = {
  'camera-poe': 'Câmera IP com PoE padrão',
  'ap-24v': 'Ponto de acesso feito para PoE passivo de 24 V',
  notebook: 'Notebook (sem PoE)',
};

export type Result = 'liga' | 'so-dados' | 'nao-liga' | 'queima';

export interface Outcome {
  result: Result;
  /** Volts on the cable pairs after the first second. */
  volts: number;
  message: string;
}

export function connect(source: Source, device: Device): Outcome {
  if (source === 'ativo') {
    if (device === 'camera-poe')
      return {
        result: 'liga',
        volts: 53,
        message:
          'O switch mediu a assinatura de 25 kΩ da câmera, leu a classe de potência e só então ligou os 53 V. A câmera liga.',
      };
    return {
      result: 'so-dados',
      volts: 0,
      message:
        device === 'notebook'
          ? 'O switch procurou a assinatura de 25 kΩ e não achou: não liga a tensão. O notebook só troca dados, sem risco.'
          : 'O ponto de acesso de PoE passivo não tem a assinatura que o switch procura. O switch não liga a tensão e o aparelho fica apagado: precisa do injetor próprio.',
    };
  }
  const volts = source === 'passivo24' ? 24 : 48;
  if (device === 'notebook')
    return {
      result: 'queima',
      volts,
      message: `O injetor põe ${volts} V nos pares sem perguntar nada. No notebook, essa tensão encontra os resistores de terminação da placa de rede, que podem queimar e levar a porta junto.`,
    };
  if (device === 'ap-24v')
    return volts === 24
      ? {
          result: 'liga',
          volts,
          message: 'É o par certo: o aparelho foi feito para 24 V passivo e liga normalmente.',
        }
      : {
          result: 'queima',
          volts,
          message:
            'O dobro da tensão que o aparelho aceita: o regulador de entrada queima. PoE passivo exige conferir a tensão nos dois lados.',
        };
  return volts === 24
    ? {
        result: 'nao-liga',
        volts,
        message:
          'A câmera padrão só liga acima de cerca de 37 V. Com 24 V ela fica apagada. Não queima, mas também não funciona.',
      }
    : {
        result: 'liga',
        volts,
        message:
          'A câmera aceita a faixa de 48 V e liga, mas sem a detecção nada protege um aparelho errado que alguém ligue no mesmo cabo amanhã.',
      };
}
