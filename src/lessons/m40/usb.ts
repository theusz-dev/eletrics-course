/**
 * Lesson 40.8: USB enumeration of a CDC (virtual serial port) device, one
 * step at a time.
 */
export interface UsbStep {
  who: 'host' | 'dispositivo' | 'fio';
  title: string;
  detail: string;
  address: number;
}

export const ENUMERATION: readonly UsbStep[] = [
  {
    who: 'fio',
    title: 'O cabo entra',
    detail:
      'O dispositivo liga um resistor de 1,5 kΩ do D+ para 3,3 V. O host vê o D+ subir e sabe que chegou um dispositivo de velocidade plena (12 Mbit/s).',
    address: 0,
  },
  {
    who: 'host',
    title: 'Reset do barramento',
    detail:
      'O host segura D+ e D− em 0 por pelo menos 10 ms. O dispositivo volta ao estado padrão, com endereço 0.',
    address: 0,
  },
  {
    who: 'host',
    title: 'GET_DESCRIPTOR (dispositivo), endereço 0',
    detail:
      'O host pede os primeiros 8 bytes do descritor do dispositivo para saber o tamanho máximo de pacote do endpoint 0.',
    address: 0,
  },
  {
    who: 'dispositivo',
    title: 'Descritor do dispositivo',
    detail:
      'Versão do USB, classe, tamanho de pacote (64 bytes), VID e PID (que identificam fabricante e produto) e o número de configurações.',
    address: 0,
  },
  {
    who: 'host',
    title: 'SET_ADDRESS (7)',
    detail:
      'O host escolhe um endereço livre. A partir da resposta, o dispositivo só atende no endereço 7.',
    address: 7,
  },
  {
    who: 'host',
    title: 'GET_DESCRIPTOR (configuração)',
    detail:
      'O host pede o descritor de configuração completo, com as interfaces e os endpoints. Num CDC: uma interface de controle com um endpoint de interrupção e uma de dados com dois endpoints bulk.',
    address: 7,
  },
  {
    who: 'host',
    title: 'GET_DESCRIPTOR (textos)',
    detail:
      'Nome do fabricante, do produto e número de série, em UTF-16. É o que aparece no gerenciador de dispositivos.',
    address: 7,
  },
  {
    who: 'host',
    title: 'O sistema escolhe o driver',
    detail:
      'Pela classe (0x02, comunicação) ou pelo par VID e PID. Para CDC, Windows, Linux e macOS têm driver pronto: aparece uma porta COM ou /dev/ttyACM0.',
    address: 7,
  },
  {
    who: 'host',
    title: 'SET_CONFIGURATION (1)',
    detail: 'O host ativa a configuração. Os endpoints de dados passam a funcionar.',
    address: 7,
  },
  {
    who: 'host',
    title: 'SET_LINE_CODING e SET_CONTROL_LINE_STATE',
    detail:
      'O programa do computador abre a porta: manda a taxa (que o CDC ignora, porque o USB não tem baud rate) e liga o DTR. Muitos firmwares só começam a mandar dados quando o DTR liga.',
    address: 7,
  },
];
