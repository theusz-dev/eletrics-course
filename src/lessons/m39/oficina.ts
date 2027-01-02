/**
 * Lesson 39.9: six prototype boards of the sensor board, each with one
 * defect (three of assembly, three of design). The student picks an
 * instrument and a test point and reads what the bench shows, then picks the
 * diagnosis. Readings are the ones a person would note on the bench.
 */

export type Instrumento = 'ohm' | 'volt' | 'scope' | 'log';
export type PontoId = '3v3' | 'vdda' | 'boot0' | 'osc' | 'sda' | 'scl' | 'led';

export const INSTRUMENTOS: Record<Instrumento, string> = {
  ohm: 'Multímetro: resistência e diodo (sem energia)',
  volt: 'Multímetro: tensão CC (energizada)',
  scope: 'Osciloscópio (energizada)',
  log: 'Serial e sonda SWD',
};

export const PONTOS: Record<PontoId, string> = {
  '3v3': '3V3 (TP1)',
  vdda: 'VDDA (TP2)',
  boot0: 'BOOT0 (R2)',
  osc: 'OSC_OUT (Y1)',
  sda: 'SDA no conector do sensor',
  scl: 'SCL no conector do sensor',
  led: 'LED D1',
};

type Tabela = Record<Exclude<Instrumento, 'log'>, Record<PontoId, string>>;

const BOA: Tabela = {
  ohm: {
    '3v3': '1,8 kΩ para o GND, subindo devagar (capacitores carregando).',
    vdda: '0,1 Ω até o 3V3 (pela ferrite FB1).',
    boot0: '10,0 kΩ para o GND.',
    osc: 'Nada útil sem energia: meça o cristal funcionando, com o osciloscópio.',
    sda: '4,7 kΩ até o 3V3 (pull-up R4).',
    scl: '4,7 kΩ até o 3V3 (pull-up R3).',
    led: 'Teste de diodo: 1,8 V no sentido da serigrafia, e o LED acende fraquinho.',
  },
  volt: {
    '3v3': '3,30 V.',
    vdda: '3,29 V.',
    boot0: '0,00 V.',
    osc: '1,6 V: o multímetro mostra a média de um sinal rápido. Use o osciloscópio.',
    sda: '3,30 V em repouso.',
    scl: '3,30 V em repouso.',
    led: 'Alterna entre 0 V e 3,3 V a cada meio segundo.',
  },
  scope: {
    '3v3': 'Reta em 3,30 V, com 15 mV de ondulação.',
    vdda: 'Reta em 3,29 V, mais limpa que o 3V3.',
    boot0: 'Reta em 0 V.',
    osc: 'Senoide de 8,000 MHz, com 1,1 V de pico a pico.',
    sda: 'Bits irregulares em rajadas a cada segundo: são os dados.',
    scl: 'Clock regular de 100 kHz em rajadas a cada segundo.',
    led: 'Quadrada de 1 Hz entre 0 e 3,3 V.',
  },
};

const LOG_BOM = [
  'SWD: IDCODE 0x2BA01477, gravação ok',
  'placa do sensor, bring-up v0.1: olá!',
  'clock: HSE 8 MHz ok, PLL 64 MHz',
  'sensor 0x44: ok, T=24,6 °C U=58 %',
  'ADC: bateria 3,81 V',
];

export type DefeitoId =
  'ponte-3v3' | 'vdda-aberto' | 'cristal' | 'boot0-solto' | 'i2c-trocado' | 'led-invertido';

export interface Placa {
  nome: string;
  queixa: string;
  defeito: DefeitoId;
  tipo: 'montagem' | 'projeto';
  leituras: Partial<Record<Exclude<Instrumento, 'log'>, Partial<Record<PontoId, string>>>>;
  log?: string[];
  conserto: string;
}

export const PLACAS: Placa[] = [
  {
    nome: 'Placa 1',
    queixa: 'Ligada na fonte com limite de 100 mA, a fonte entra em limite e nada acontece.',
    defeito: 'ponte-3v3',
    tipo: 'montagem',
    leituras: {
      ohm: { '3v3': '0,3 Ω para o GND.', vdda: '0,3 Ω para o GND.' },
      volt: {
        '3v3': '0,04 V, e a fonte está em limite de corrente.',
        vdda: '0,04 V.',
        sda: '0,04 V.',
        scl: '0,04 V.',
        led: '0 V.',
        osc: '0 V.',
      },
      scope: {
        '3v3': 'Reta em 0 V.',
        vdda: 'Reta em 0 V.',
        osc: 'Reta em 0 V.',
        sda: 'Reta em 0 V.',
        scl: 'Reta em 0 V.',
        led: 'Reta em 0 V.',
      },
    },
    log: ['SWD: nenhum alvo encontrado (tensão do alvo 0,0 V)', '(nada na serial)'],
    conserto:
      'Ponte de solda entre o 3V3 e o terra, no capacitor C2 junto do regulador. Tirar com malha dessoldadora, medir de novo a resistência e só então energizar.',
  },
  {
    nome: 'Placa 2',
    queixa:
      'O firmware roda e o sensor responde, mas a tensão da bateria no ADC sai sempre errada.',
    defeito: 'vdda-aberto',
    tipo: 'projeto',
    leituras: {
      ohm: { vdda: 'Aberto (OL) até o 3V3.' },
      volt: { vdda: '0,6 V.' },
      scope: { vdda: 'Reta em 0,6 V, com ruído.' },
    },
    log: [...LOG_BOM.slice(0, 4), 'ADC: bateria 0,00 V (leitura bruta 4095)'],
    conserto:
      'No esquema, a saída da ferrite recebeu o nome +3V3_A e o pino VDDA, +3V3A: duas redes diferentes, que nunca se ligaram. O chip só vivia pelos diodos internos. Corrigir o nome da rede no esquema; no protótipo, um fio entre FB1 e o pino VDDA.',
  },
  {
    nome: 'Placa 3',
    queixa:
      'Tudo funciona, mas a serial às vezes sai com lixo e os tempos do firmware estão errados.',
    defeito: 'cristal',
    tipo: 'montagem',
    leituras: {
      volt: { osc: '0,00 V.' },
      scope: { osc: 'Reta em 0 V: o cristal não oscila.' },
    },
    log: [
      'SWD: IDCODE 0x2BA01477, gravação ok',
      'placa do sensor, bring-up v0.1: olá!',
      '!AVISO: HSE não partiu em 100 ms; usando o oscilador interno',
      'sensor 0x44: ok, T=24,6 °C U=58 %',
      'ADC: bateria 3,81 V',
    ],
    conserto:
      'C9 e C10 são de 100 nF, do rolo errado da máquina de montagem; o certo é 12 pF. Com o oscilador interno, menos preciso, a serial erra quando a temperatura muda. Trocar os dois capacitores.',
  },
  {
    nome: 'Placa 4',
    queixa:
      'Às vezes liga e funciona; às vezes liga e não faz nada, nem pisca o LED. A sonda SWD sempre conecta.',
    defeito: 'boot0-solto',
    tipo: 'projeto',
    leituras: {
      ohm: { boot0: 'Aberto (OL): nada liga o pino ao terra nem ao 3V3.' },
      volt: { boot0: 'Varia entre 0,2 V e 1,9 V quando a mão se aproxima.' },
      scope: { boot0: 'Ruído de 60 Hz com 1,5 V de pico a pico.' },
    },
    log: [
      'SWD: IDCODE 0x2BA01477, gravação ok',
      '(num reset aparece o olá; no outro, nada: o chip entrou no bootloader)',
    ],
    conserto:
      'O resistor de BOOT0 não está no esquema: o pino ficou solto. Acrescentar 10 kΩ para o terra no esquema; no protótipo, soldar um resistor do pino BOOT0 ao terra mais próximo.',
  },
  {
    nome: 'Placa 5',
    queixa: 'Tudo funciona menos o sensor: o firmware diz que ele não responde.',
    defeito: 'i2c-trocado',
    tipo: 'projeto',
    leituras: {
      scope: {
        sda: 'Clock regular de 100 kHz em rajadas: este é o sinal do SCL.',
        scl: 'Bits irregulares em rajadas: este é o sinal de dados.',
      },
    },
    log: [...LOG_BOM.slice(0, 3), '!ERRO: sensor 0x44 não responde (NACK)', 'ADC: bateria 3,81 V'],
    conserto:
      'O símbolo do conector do sensor tinha SDA e SCL na ordem contrária da placa do sensor. Corrigir o esquema; no protótipo, cruzar os dois fios do cabo, ou trocar os pinos no firmware se o chip permitir remapear.',
  },
  {
    nome: 'Placa 6',
    queixa: 'O firmware diz que está piscando o LED, mas o LED não acende.',
    defeito: 'led-invertido',
    tipo: 'montagem',
    leituras: {
      ohm: { led: 'Teste de diodo: OL no sentido da serigrafia; 1,8 V no sentido contrário.' },
    },
    conserto:
      'O LED foi montado invertido: o pino está certo (alterna entre 0 e 3,3 V) e o firmware também. Dessoldar e montar girado, conferindo o catodo pela marca do encapsulamento.',
  },
];

export function ler(placa: Placa, inst: Instrumento, ponto: PontoId): string {
  if (inst === 'log') return (placa.log ?? LOG_BOM).join('\n');
  return placa.leituras[inst]?.[ponto] ?? BOA[inst][ponto];
}

export function logDa(placa: Placa): string[] {
  return placa.log ?? LOG_BOM;
}

export const DIAGNOSTICOS: { id: DefeitoId | 'firmware' | 'sensor'; texto: string }[] = [
  { id: 'ponte-3v3', texto: 'Curto entre o 3V3 e o terra' },
  { id: 'vdda-aberto', texto: 'VDDA sem ligação com o 3V3' },
  { id: 'cristal', texto: 'Cristal que não oscila' },
  { id: 'boot0-solto', texto: 'BOOT0 sem resistor, flutuando' },
  { id: 'i2c-trocado', texto: 'SDA e SCL trocados no conector do sensor' },
  { id: 'led-invertido', texto: 'LED montado invertido' },
  { id: 'firmware', texto: 'Erro no firmware' },
  { id: 'sensor', texto: 'Sensor queimado' },
];

export function conferir(placa: Placa, diag: string): boolean {
  return placa.defeito === diag;
}
