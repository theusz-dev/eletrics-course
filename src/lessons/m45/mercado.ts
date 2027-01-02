/**
 * Lesson 45.1: the skills that embedded job ads ask for, by role, and where
 * each one is taught in the course. Pure; tested in m45.test.ts.
 *
 * The lists summarize what is common in Brazilian and international ads for
 * junior and mid-level roles. They are a map, not a rule: each company asks
 * for a different mix.
 */

export interface Habilidade {
  id: string;
  nome: string;
  /** Where the course teaches it. */
  onde: string;
}

export const HABILIDADES: Habilidade[] = [
  { id: 'c', nome: 'C para microcontroladores', onde: 'M37' },
  { id: 'registradores', nome: 'Periféricos pelos registradores', onde: 'M38' },
  { id: 'interrupcoes', nome: 'Interrupções, timers e DMA', onde: 'M38' },
  { id: 'esquema', nome: 'Ler esquema e folha de dados', onde: 'M38, M39' },
  { id: 'bancada', nome: 'Multímetro, osciloscópio e bring-up', onde: 'M03, M39' },
  { id: 'protocolos', nome: 'UART, I2C, SPI e CAN', onde: 'M40' },
  { id: 'arquitetura', nome: 'Arquitetura em camadas e máquinas de estado', onde: 'M41' },
  { id: 'rtos', nome: 'RTOS (FreeRTOS, Zephyr)', onde: 'M42, M49' },
  { id: 'conectividade', nome: 'Wi-Fi, BLE e MQTT', onde: 'M43' },
  { id: 'python', nome: 'Python para testes e ferramentas', onde: 'M44' },
  { id: 'depuracao', nome: 'Depuração com SWD/JTAG e GDB', onde: '45.2' },
  { id: 'testes', nome: 'Testes unitários de firmware', onde: '45.3' },
  { id: 'git', nome: 'Git, revisão de código e CI', onde: '45.4' },
  { id: 'linux', nome: 'Linux embarcado (Yocto, Buildroot, drivers)', onde: 'M47' },
  { id: 'cpp', nome: 'C++ moderno', onde: 'M48' },
  { id: 'seguranca', nome: 'Segurança de firmware', onde: 'M51' },
  { id: 'pcb', nome: 'Projeto de placas (esquema e layout)', onde: 'M24' },
  { id: 'normas', nome: 'Normas, EMC e homologação', onde: '45.5, M53' },
];

export type Peso = 'essencial' | 'diferencial';

export interface Cargo {
  id: string;
  nome: string;
  resumo: string;
  /** Skill id → weight. Skills left out are not usually asked for. */
  pede: Record<string, Peso>;
}

export const CARGOS: Cargo[] = [
  {
    id: 'firmware',
    nome: 'Desenvolvedor de firmware',
    resumo:
      'Escreve o programa que roda no microcontrolador: drivers, lógica, comunicação. A vaga mais comum da área.',
    pede: {
      c: 'essencial',
      registradores: 'essencial',
      interrupcoes: 'essencial',
      esquema: 'essencial',
      protocolos: 'essencial',
      depuracao: 'essencial',
      git: 'essencial',
      rtos: 'diferencial',
      arquitetura: 'diferencial',
      testes: 'diferencial',
      bancada: 'diferencial',
      python: 'diferencial',
      cpp: 'diferencial',
    },
  },
  {
    id: 'iot',
    nome: 'Desenvolvedor IoT',
    resumo:
      'Faz o dispositivo conectado e a ponta até a nuvem: rádio, MQTT, atualização remota, consumo de bateria.',
    pede: {
      c: 'essencial',
      conectividade: 'essencial',
      rtos: 'essencial',
      protocolos: 'essencial',
      git: 'essencial',
      depuracao: 'diferencial',
      python: 'diferencial',
      seguranca: 'diferencial',
      testes: 'diferencial',
      interrupcoes: 'diferencial',
    },
  },
  {
    id: 'linux',
    nome: 'Engenheiro de Linux embarcado',
    resumo:
      'Monta e mantém o sistema Linux de placas maiores: roteadores, centrais multimídia, gateways industriais.',
    pede: {
      c: 'essencial',
      linux: 'essencial',
      git: 'essencial',
      esquema: 'essencial',
      python: 'diferencial',
      cpp: 'diferencial',
      seguranca: 'diferencial',
      protocolos: 'diferencial',
      testes: 'diferencial',
    },
  },
  {
    id: 'hardware',
    nome: 'Engenheiro de hardware',
    resumo:
      'Projeta a placa: esquema, escolha de componentes, layout, testes de bancada e de EMC. Escreve firmware de teste.',
    pede: {
      pcb: 'essencial',
      esquema: 'essencial',
      bancada: 'essencial',
      normas: 'essencial',
      c: 'diferencial',
      protocolos: 'diferencial',
      python: 'diferencial',
      git: 'diferencial',
    },
  },
  {
    id: 'validacao',
    nome: 'Engenheiro de validação e testes',
    resumo:
      'Prova que o produto funciona: escreve planos de teste, automatiza a bancada, acha e documenta defeitos.',
    pede: {
      python: 'essencial',
      testes: 'essencial',
      bancada: 'essencial',
      protocolos: 'essencial',
      git: 'essencial',
      c: 'diferencial',
      depuracao: 'diferencial',
      normas: 'diferencial',
      esquema: 'diferencial',
    },
  },
];

export interface Cobertura {
  essenciais: number;
  essenciaisTotal: number;
  diferenciais: number;
  diferenciaisTotal: number;
  /** Essential skills the student still lacks, in the order of HABILIDADES. */
  faltam: Habilidade[];
}

/** How much of a role the student already covers. */
export function cobertura(cargo: Cargo, conhecidas: ReadonlySet<string>): Cobertura {
  let essenciais = 0;
  let essenciaisTotal = 0;
  let diferenciais = 0;
  let diferenciaisTotal = 0;
  const faltam: Habilidade[] = [];
  for (const h of HABILIDADES) {
    const peso = cargo.pede[h.id];
    if (!peso) continue;
    const sabe = conhecidas.has(h.id);
    if (peso === 'essencial') {
      essenciaisTotal++;
      if (sabe) essenciais++;
      else faltam.push(h);
    } else {
      diferenciaisTotal++;
      if (sabe) diferenciais++;
    }
  }
  return { essenciais, essenciaisTotal, diferenciais, diferenciaisTotal, faltam };
}
