/**
 * The planned curriculum (docs/plano/01-curriculo.md): every module and the
 * slug of every lesson, before the content fronts write them.
 *
 * The site uses it to show what is coming ("em breve") on the home page, the
 * module catalog and the tracks, and the track YAML files point to these ids.
 * Once a lesson is published, its file takes over; the others stay "em breve".
 * Content fronts keep the slugs below, so the tracks keep pointing to the right
 * lessons (src/course/catalog.ts checks this at build time).
 */
import type { IconName } from '../components/icons';

export interface PlannedLesson {
  /** `m01-eletricidade-do-zero/04-lei-de-ohm` */
  id: string;
  titulo: string;
  /** Lessons marked (A) in the curriculum can be skipped. */
  avancada?: boolean;
}

export interface PlannedModule {
  id: string;
  numero: number;
  parte: 1 | 2 | 3 | 4 | 5;
  titulo: string;
  resumo: string;
  icone: IconName;
  aulas: PlannedLesson[];
}

type LessonSpec = [slug: string, titulo: string, avancada?: 'A'];

function mod(
  id: string,
  parte: PlannedModule['parte'],
  titulo: string,
  resumo: string,
  icone: IconName,
  aulas: LessonSpec[],
): PlannedModule {
  const numero = Number(id.slice(1, 3));
  return {
    id,
    numero,
    parte,
    titulo,
    resumo,
    icone,
    aulas: aulas.map(([slug, t, a]) => ({
      id: `${id}/${slug}`,
      titulo: t,
      ...(a ? { avancada: true } : {}),
    })),
  };
}

export const CURRICULUM: PlannedModule[] = [
  // Parte 1 · Fundamentos
  mod(
    'm00-comece-aqui',
    1,
    'Comece aqui',
    'Como o curso funciona, as regras de segurança que valem para tudo e as ferramentas que você vai usar.',
    'inicio',
    [
      ['01-como-usar-este-curso', 'Como usar este curso'],
      ['02-seguranca-em-eletricidade', 'Segurança em eletricidade'],
      ['03-ferramentas-essenciais', 'Ferramentas essenciais'],
    ],
  ),
  mod(
    'm01-eletricidade-do-zero',
    1,
    'Eletricidade do zero',
    'Carga, corrente, tensão, resistência e potência: as grandezas que explicam qualquer circuito.',
    'raio',
    [
      ['01-atomos-eletrons-e-carga', 'Átomos, elétrons e carga'],
      ['02-corrente-eletrica', 'Corrente elétrica'],
      ['03-tensao', 'Tensão'],
      ['04-lei-de-ohm', 'Resistência e Lei de Ohm'],
      ['05-potencia-e-energia', 'Potência e energia'],
      ['06-unidades-e-ordens-de-grandeza', 'Unidades e ordens de grandeza'],
    ],
  ),
  mod(
    'm02-circuitos-cc',
    1,
    'Circuitos de corrente contínua',
    'Série, paralelo, Kirchhoff e divisores: como analisar e prever o que um circuito vai fazer.',
    'circuito',
    [
      ['01-o-circuito-eletrico', 'O circuito elétrico'],
      ['02-associacao-em-serie', 'Associação em série'],
      ['03-associacao-em-paralelo', 'Associação em paralelo'],
      ['04-circuitos-mistos', 'Circuitos mistos'],
      ['05-leis-de-kirchhoff', 'Leis de Kirchhoff'],
      ['06-divisores-de-tensao-e-corrente', 'Divisores de tensão e de corrente'],
      ['07-fontes-reais-e-baterias', 'Fontes reais e baterias'],
      ['08-thevenin-norton-e-superposicao', 'Thévenin, Norton e superposição', 'A'],
      ['09-maxima-transferencia-de-potencia', 'Máxima transferência de potência', 'A'],
    ],
  ),
  mod(
    'm03-medicoes',
    1,
    'Medições e instrumentos',
    'Multímetro, alicate amperímetro, osciloscópio e protoboard: medir certo e com segurança.',
    'multimetro',
    [
      ['01-multimetro', 'O multímetro por dentro e por fora'],
      ['02-medindo-tensao', 'Medindo tensão CC e CA com segurança'],
      ['03-medindo-corrente', 'Medindo corrente'],
      ['04-resistencia-continuidade-e-diodo', 'Resistência, continuidade e teste de diodo'],
      ['05-osciloscopio', 'Osciloscópio'],
      ['06-protoboard-e-fonte-de-bancada', 'Protoboard e fonte de bancada'],
    ],
  ),
  mod(
    'm04-passivos',
    1,
    'Componentes passivos',
    'Resistores, capacitores, indutores, fusíveis, chaves e relés: o que são e como se comportam.',
    'resistor',
    [
      ['01-resistores', 'Resistores'],
      ['02-resistores-variaveis', 'Resistores variáveis'],
      ['03-capacitores', 'Capacitores'],
      ['04-circuito-rc', 'Circuito RC'],
      ['05-indutores-e-circuito-rl', 'Indutores e circuito RL'],
      ['06-fusiveis-e-protecao', 'Fusíveis e proteção'],
      ['07-chaves-botoes-e-reles', 'Chaves, botões e relés'],
    ],
  ),

  // Parte 2 · Eletromagnetismo, corrente alternada e instalações
  mod(
    'm05-magnetismo',
    2,
    'Magnetismo e eletromagnetismo',
    'Ímãs, eletroímãs, indução, transformadores e sensores magnéticos como o fim de curso do portão.',
    'ima',
    [
      ['01-imas-e-campo-magnetico', 'Ímãs e campo magnético'],
      ['02-eletroimas-e-solenoides', 'Eletroímãs e solenoides'],
      ['03-inducao-eletromagnetica', 'Indução eletromagnética'],
      ['04-transformadores', 'Transformadores'],
      ['05-sensores-magneticos', 'Sensores magnéticos'],
      ['06-reles-e-contatores', 'Relés e contatores em detalhe'],
    ],
  ),
  mod(
    'm06-corrente-alternada',
    2,
    'Corrente alternada',
    'A senoide da tomada: valor eficaz, fase, impedância, potência e sistemas trifásicos.',
    'senoide',
    [
      ['01-da-cc-a-ca', 'Da corrente contínua à alternada'],
      ['02-pico-eficaz-e-medio', 'Pico, eficaz (RMS) e médio'],
      ['03-fase-e-fasores', 'Fase e fasores'],
      ['04-reatancia-e-impedancia', 'Reatância e impedância'],
      ['05-potencia-e-fator-de-potencia', 'Potência em CA e fator de potência'],
      ['06-ressonancia-e-filtros', 'Ressonância e filtros', 'A'],
      ['07-monofasico-bifasico-e-trifasico', 'Sistemas monofásico, bifásico e trifásico'],
    ],
  ),
  mod(
    'm07-instalacoes',
    2,
    'Instalações elétricas residenciais',
    'Da rua até a tomada: quadro, disjuntores, DR, fios, tomadas, interruptores e chuveiro.',
    'casa',
    [
      ['01-da-rua-ate-a-tomada', 'Da rua até a tomada'],
      ['02-fase-neutro-e-terra', 'Fase, neutro e terra'],
      ['03-disjuntores-dr-e-dps', 'Disjuntores, DR e DPS'],
      ['04-fios-e-cabos', 'Fios e cabos'],
      ['05-tomadas-e-plugues', 'Tomadas e plugues'],
      ['06-interruptores', 'Interruptores'],
      ['07-iluminacao', 'Iluminação'],
      ['08-chuveiro-eletrico', 'Chuveiro elétrico por dentro'],
    ],
  ),
  mod(
    'm08-motores',
    2,
    'Motores elétricos',
    'Como a eletricidade vira movimento, do motor de brinquedo ao motor do portão.',
    'motor',
    [
      ['01-motor-cc', 'Motor de corrente contínua'],
      ['02-ponte-h-e-pwm', 'Ponte H e PWM'],
      ['03-motor-de-inducao-trifasico', 'Motor de indução trifásico'],
      ['04-motor-monofasico-capacitor', 'Motor monofásico com capacitor'],
      ['05-passo-servo-e-brushless', 'Passo, servo e brushless'],
      ['06-redutores-torque-e-potencia', 'Redutores, torque e potência mecânica'],
    ],
  ),

  // Parte 3 · Eletrônica
  mod(
    'm09-semicondutores',
    3,
    'Semicondutores',
    'Diodos, LEDs, transistores, MOSFETs e TRIACs: os componentes que controlam a corrente.',
    'diodo',
    [
      ['01-juncao-pn', 'Semicondutores e junção PN'],
      ['02-diodo', 'Diodo'],
      ['03-retificadores', 'Retificadores'],
      ['04-leds', 'LEDs'],
      ['05-diodo-zener', 'Diodo Zener e regulação'],
      ['06-transistor-como-chave', 'Transistor bipolar como chave'],
      ['07-transistor-como-amplificador', 'Transistor como amplificador', 'A'],
      ['08-mosfet', 'MOSFET'],
      ['09-tiristores-e-isolamento', 'Tiristores e isolamento'],
    ],
  ),
  mod(
    'm10-fontes',
    3,
    'Fontes de alimentação e energia',
    'Fontes lineares e chaveadas, baterias, nobreak e energia solar.',
    'bateria',
    [
      ['01-fonte-linear', 'Fonte linear completa'],
      ['02-fontes-chaveadas', 'Fontes chaveadas'],
      ['03-baterias-e-nobreak', 'Baterias e nobreak'],
      ['04-energia-solar', 'Energia solar fotovoltaica'],
    ],
  ),
  mod(
    'm11-digital',
    3,
    'Eletrônica digital',
    'Níveis lógicos, portas, debounce, contadores, o 555 e PWM.',
    'logica',
    [
      ['01-analogico-e-digital', 'Analógico × digital'],
      ['02-portas-logicas', 'Portas lógicas'],
      ['03-pull-up-pull-down-e-debounce', 'Pull-up, pull-down e debounce'],
      ['04-flip-flops-contadores-e-memoria', 'Flip-flops, contadores e memória'],
      ['05-ci-555', 'O CI 555'],
      ['06-conversao-ad-da-e-pwm', 'Conversão AD/DA e PWM'],
    ],
  ),
  mod(
    'm12-microcontroladores',
    3,
    'Microcontroladores, sensores e automação',
    'Como um equipamento "pensa": GPIO, máquinas de estado, sensores, atuadores e automação.',
    'chip',
    [
      ['01-o-que-e-um-microcontrolador', 'O que é um microcontrolador'],
      ['02-maquinas-de-estado', 'Máquinas de estado'],
      ['03-sensores', 'Sensores'],
      ['04-atuadores', 'Atuadores'],
      ['05-programando-um-microcontrolador', 'Programando um microcontrolador'],
      ['06-automacao-residencial', 'Automação residencial'],
    ],
  ),
  mod(
    'm13-sem-fio',
    3,
    'Comunicação sem fio e controle remoto',
    'Ondas, antenas e controles remotos de 433 MHz, infravermelho, Bluetooth e Wi-Fi.',
    'antena',
    [
      ['01-ondas-eletromagneticas', 'Ondas eletromagnéticas'],
      ['02-antenas', 'Antenas'],
      ['03-controles-remotos', 'Controles remotos'],
      ['04-infravermelho-bluetooth-e-wifi', 'Infravermelho, Bluetooth e Wi-Fi'],
    ],
  ),

  // Parte 4 · Oficina
  mod(
    'm14-placas',
    4,
    'Placas eletrônicas: leitura, montagem e solda',
    'Ler esquemas, reconhecer cada peça de uma placa, configurar jumpers e soldar bem.',
    'placa',
    [
      ['01-simbolos-e-esquemas', 'Símbolos e leitura de esquemas'],
      ['02-anatomia-da-placa', 'Anatomia de uma placa de circuito impresso'],
      ['03-identificando-componentes', 'Identificando componentes numa placa'],
      ['04-jumpers-e-dip-switches', 'Jumpers, DIP switches e configuração'],
      ['05-soldagem-e-dessoldagem', 'Soldagem e dessoldagem'],
      ['06-bornes-conectores-e-emendas', 'Bornes, conectores e emendas'],
    ],
  ),
  mod(
    'm15-diagnostico',
    4,
    'Diagnóstico e manutenção',
    'Do sintoma à causa: testar componentes e achar o defeito com método.',
    'lupa',
    [
      ['01-metodo-de-diagnostico', 'Método de diagnóstico'],
      ['02-testando-componentes', 'Testando componentes'],
      ['03-defeitos-comuns', 'Defeitos comuns em placas e fontes'],
      ['04-aparelho-que-nao-liga', 'Caso guiado: aparelho que não liga'],
    ],
  ),
  mod(
    'm16-portao',
    4,
    'Projeto real: automatizador de portão',
    'Motor, central, sensores e controle: trocar e ajustar o automatizador com segurança.',
    'portao',
    [
      ['01-anatomia-do-automatizador', 'Anatomia de um automatizador'],
      ['02-o-motor-do-portao', 'O motor do portão'],
      ['03-a-central-por-dentro', 'A central por dentro'],
      ['04-fim-de-curso-e-sensores', 'Fim de curso e sensores'],
      ['05-seguranca-e-acessorios', 'Segurança e acessórios'],
      ['06-controle-remoto-e-receptor', 'Controle remoto e receptor'],
      ['07-trocar-motor-e-central', 'Prática: trocar o motor e a central'],
      ['08-ajustes-e-testes', 'Ajustes e testes finais'],
      ['09-diagnostico-do-portao', 'Diagnóstico de defeitos do portão'],
    ],
  ),
  mod(
    'm17-projetos',
    4,
    'Mais projetos da vida real',
    'Ventilador de teto, interruptor paralelo, fita de LED, fechadura, carro, backup e automação.',
    'ferramenta',
    [
      ['01-ventilador-de-teto', 'Ventilador de teto'],
      ['02-escada-interruptor-paralelo', 'Escada com interruptor paralelo e sensor de presença'],
      ['03-fita-de-led', 'Fita de LED com fonte e dimmer'],
      ['04-fechadura-e-porteiro', 'Fechadura elétrica e porteiro eletrônico'],
      ['05-sistema-eletrico-do-carro', 'Sistema elétrico do carro'],
      ['06-backup-de-energia', 'Backup de energia'],
      ['07-lampada-com-esp32', 'Automatizar uma lâmpada com ESP32 e relé'],
    ],
  ),

  // Parte 5 · Especializações (docs/plano/06-especializacoes.md)
  mod(
    'm18-eletrodomesticos',
    5,
    'Conserto de eletrodomésticos',
    'Do ferro à máquina de lavar: como cada aparelho funciona, onde costuma falhar e como achar o defeito medindo.',
    'ferramenta',
    [
      ['01-antes-de-abrir', 'Antes de abrir o aparelho'],
      ['02-ferro-sanduicheira-e-cafeteira', 'Ferro, sanduicheira e cafeteira'],
      ['03-ventilador-de-mesa', 'Ventilador de mesa'],
      ['04-liquidificador-e-furadeira', 'Liquidificador e furadeira'],
      ['05-geladeira-e-ar-condicionado', 'Geladeira e ar-condicionado'],
      ['06-maquina-de-lavar-por-dentro', 'Máquina de lavar por dentro'],
      ['07-maquina-de-lavar-com-defeito', 'Máquina de lavar com defeito'],
      ['08-micro-ondas', 'Micro-ondas'],
      ['09-fontes-chaveadas-e-tv-led', 'Fontes chaveadas e TV LED'],
      ['10-oficina-tres-aparelhos', 'Oficina: três aparelhos na bancada'],
    ],
  ),
  mod(
    'm19-comandos-eletricos',
    5,
    'Comandos elétricos e automação industrial',
    'Do contator ao CLP: partidas de motor, inversor, sensores, segurança de máquinas e programação em Ladder.',
    'motor',
    [
      ['01-componentes-do-painel', 'Os componentes do painel'],
      ['02-partida-direta', 'Partida direta'],
      ['03-reversao-de-sentido', 'Reversão de sentido'],
      ['04-partida-estrela-triangulo', 'Partida estrela-triângulo'],
      ['05-soft-starter-e-inversor', 'Soft-starter e inversor de frequência'],
      ['06-sensores-e-comando-em-24-v', 'Sensores e o comando em 24 V'],
      ['07-seguranca-de-maquinas', 'Segurança de máquinas'],
      ['08-clp-por-dentro', 'O CLP por dentro'],
      ['09-programar-em-ladder', 'Programar em Ladder'],
      ['10-oficina-caixa-dagua-e-esteira', 'Oficina: caixa d’água e esteira'],
    ],
  ),
  mod(
    'm20-energia-solar',
    5,
    'Energia solar e baterias',
    'Da conta de luz ao telhado: painéis em série e em paralelo, MPPT e inversor, sistema ligado à rede e isolado, baterias de lítio e recarga de carro elétrico.',
    'sol',
    [
      ['01-consumo-e-sol', 'Quanto você consome e quanto o sol entrega'],
      ['02-paineis-em-serie-e-em-paralelo', 'Painéis em série e em paralelo'],
      ['03-mppt-e-inversor', 'MPPT e inversor'],
      ['04-sistema-ligado-a-rede', 'Sistema ligado à rede'],
      ['05-sistema-isolado-e-hibrido', 'Sistema isolado e híbrido'],
      ['06-bancos-de-litio-e-bms', 'Bancos de lítio e BMS'],
      ['07-protecao-do-lado-cc', 'Proteção do lado CC'],
      ['08-carregador-de-carro-eletrico', 'Carregador de carro elétrico'],
      ['09-dimensionar-uma-casa', 'Oficina: dimensionar uma casa'],
    ],
  ),
  mod(
    'm21-casa-inteligente',
    5,
    'Casa inteligente e segurança',
    'Automação que funciona sem depender da nuvem: MQTT, Home Assistant, relés inteligentes, câmeras, alarme, cerca elétrica e controle de acesso.',
    'casa',
    [
      ['01-como-a-casa-conversa', 'Como a casa conversa'],
      ['02-mqtt', 'MQTT'],
      ['03-home-assistant-e-esphome', 'Home Assistant e ESPHome'],
      ['04-interruptores-e-reles-inteligentes', 'Interruptores e relés inteligentes'],
      ['05-medir-o-consumo-da-casa', 'Medir o consumo da casa'],
      ['06-cameras', 'Câmeras'],
      ['07-alarme-e-cerca-eletrica', 'Alarme e cerca elétrica'],
      ['08-interfone-e-controle-de-acesso', 'Interfone e controle de acesso'],
      ['09-oficina-casa-completa', 'Oficina: a casa completa'],
    ],
  ),
  mod(
    'm22-automotiva',
    5,
    'Elétrica automotiva',
    'Partida, carga, sensores, injeção, rede CAN e scanner: achar o defeito do carro com multímetro e método.',
    'bateria',
    [
      ['01-esquema-eletrico-do-carro', 'Ler o esquema elétrico do carro'],
      ['02-bateria-e-partida', 'Bateria e partida'],
      ['03-alternador', 'Alternador'],
      ['04-iluminacao-e-acessorios', 'Iluminação e acessórios'],
      ['05-sensores-do-motor', 'Sensores do motor'],
      ['06-ignicao-e-injecao', 'Ignição e injeção'],
      ['07-rede-can', 'Rede CAN'],
      ['08-scanner-obd', 'Scanner OBD-II'],
      ['09-oficina-carro-sem-bateria', 'Oficina: o carro que amanhece sem bateria'],
    ],
  ),
  mod(
    'm23-audio',
    5,
    'Áudio e eletrônica analógica',
    'Do microfone ao alto-falante: decibel, amplificador operacional, filtros, osciladores, ruído e amplificadores de potência, com o som do circuito para ouvir.',
    'senoide',
    [
      ['01-som-como-sinal', 'Som como sinal elétrico'],
      ['02-amplificador-operacional', 'Amplificador operacional'],
      ['03-ganho-na-pratica', 'Ganho na prática'],
      ['04-filtros-ativos-e-equalizador', 'Filtros ativos e equalizador'],
      ['05-osciladores', 'Osciladores'],
      ['06-pre-amplificador-e-ruido', 'Pré-amplificador e ruído'],
      ['07-amplificador-de-potencia', 'Amplificador de potência'],
      ['08-alto-falantes-e-caixas', 'Alto-falantes e caixas'],
      ['09-amplificador-para-o-celular', 'Oficina: amplificador para o celular'],
    ],
  ),
  mod(
    'm24-projeto-de-placas',
    5,
    'Projeto de placas',
    'Do esquema no KiCad à placa montada e testada: footprints, trilhas, fabricação, solda SMD e primeira energização.',
    'placa',
    [
      ['01-da-protoboard-ao-projeto', 'Da protoboard ao projeto'],
      ['02-esquema-no-kicad', 'Esquema no KiCad'],
      ['03-encapsulamentos-e-footprints', 'Encapsulamentos e footprints'],
      ['04-posicionamento-e-trilhas', 'Posicionamento e trilhas'],
      ['05-conferir-e-fabricar', 'Conferir e fabricar'],
      ['06-solda-smd', 'Solda SMD'],
      ['07-primeira-energizacao', 'Primeira energização'],
      ['08-oficina-modulo-de-rele', 'Oficina: módulo de relé com ESP32'],
    ],
  ),
  mod(
    'm25-mobilidade-eletrica',
    5,
    'Baterias e mobilidade elétrica',
    'Bicicletas, patinetes e carros elétricos: células de lítio, baterias em série e em paralelo, BMS, carga e vida útil, motor brushless, freio regenerativo, recarga em casa, segurança contra incêndio e diagnóstico.',
    'bateria',
    [
      ['01-celulas-de-litio-por-dentro', 'Células de lítio por dentro'],
      ['02-celulas-em-serie-e-em-paralelo', 'Associar células em série e em paralelo'],
      ['03-bms', 'BMS, a placa que protege a bateria'],
      ['04-carga-e-vida-util', 'Carga lenta, carga rápida e vida útil'],
      ['05-motor-brushless-e-controlador', 'Motor brushless e o controlador'],
      ['06-freio-regenerativo', 'Freio que devolve energia'],
      ['07-recarga-do-carro-em-casa', 'Carregador de carro elétrico em casa'],
      ['08-por-que-a-bateria-pega-fogo', 'Segurança: por que uma bateria pega fogo'],
      ['09-oficina-bicicleta-sem-autonomia', 'Oficina: a bicicleta elétrica que perdeu autonomia'],
    ],
  ),
  mod(
    'm26-robotica',
    5,
    'Robótica',
    'Do motor à roda e do sensor à decisão: driver, encoder, sensores de linha e de distância, controle PID, alimentação, servos e um robô que segue linha.',
    'chip',
    [
      ['01-o-robo-por-dentro', 'O robô por dentro'],
      ['02-motores-rodas-e-driver', 'Motores, rodas e driver'],
      ['03-encoder-e-odometria', 'Encoder e odometria'],
      ['04-sensores-de-linha-e-distancia', 'Sensores de linha e de distância'],
      ['05-controle-pid', 'Controle em malha fechada e PID'],
      ['06-robo-que-segue-linha', 'O robô que segue linha'],
      ['07-alimentacao-e-ruido', 'Alimentação e ruído do motor'],
      ['08-servos-e-braco-robotico', 'Servos e braço robótico'],
      ['09-oficina-robo-que-sai-da-pista', 'Oficina: o robô que sai da pista'],
    ],
  ),
  mod(
    'm27-conserto-de-celulares',
    5,
    'Conserto de celulares e notebooks',
    'Achar o defeito numa placa de verdade, do sintoma à peça queimada: fonte de bancada, esquema e mapa da placa, linhas de alimentação, curto, bateria, USB-C, tela, microsolda e placa molhada.',
    'chip',
    [
      ['01-celular-por-dentro', 'Um celular por dentro'],
      ['02-bancada-e-ferramentas', 'Bancada e ferramentas'],
      ['03-esquema-e-mapa-da-placa', 'Ler o esquema e o mapa da placa'],
      ['04-linhas-de-alimentacao', 'As linhas de alimentação e a ordem em que ligam'],
      ['05-achar-um-curto', 'Achar um curto na placa'],
      ['06-bateria-e-usb-c', 'Bateria, conector de carga e USB-C'],
      ['07-tela-toque-e-cabos-flat', 'Tela, toque e cabos flat'],
      ['08-microsolda', 'Microsolda: componentes SMD minúsculos'],
      ['09-placa-que-caiu-na-agua', 'Placa que caiu na água'],
      ['10-oficina-notebook-que-nao-liga', 'Oficina: o notebook que não liga'],
    ],
  ),
  mod(
    'm30-redes-e-fibra-optica',
    5,
    'Redes e fibra óptica',
    'Como a internet chega até o celular, do laser na central ao Wi-Fi do quarto: par trançado e crimpagem, PoE, endereços, Wi-Fi na prática, fibra, GPON, conectores e emendas, e a oficina da internet que cai.',
    'antena',
    [
      ['01-como-a-internet-chega', 'Como a internet chega até a sua casa'],
      ['02-bits-no-par-trancado', 'Bits num par de fios trançados'],
      ['03-cabo-de-rede-e-crimpagem', 'Cabo de rede: cores, crimpagem e teste'],
      ['04-poe', 'PoE: energia pelo cabo de rede'],
      ['05-switch-roteador-e-enderecos', 'Switch, roteador e endereços'],
      ['06-wi-fi-na-pratica', 'Wi-Fi na prática: sinal, paredes e canais'],
      ['07-luz-dentro-do-vidro', 'A luz dentro do vidro: como a fibra funciona'],
      ['08-gpon-e-orcamento-de-potencia', 'GPON, splitter e orçamento de potência'],
      ['09-conectores-emendas-e-ferramentas', 'Conectores, emendas e ferramentas de fibra'],
      ['10-oficina-internet-que-cai', 'Oficina: a internet que fica lenta e cai'],
    ],
  ),
];
