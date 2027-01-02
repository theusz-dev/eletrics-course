/**
 * Lesson 40.9: a data logger with an I2C temperature and humidity sensor and
 * an SPI NOR flash, with a USB or UART console, published as a portfolio
 * project. Low voltage only: everything runs from the board's USB port.
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'registrador-de-dados',
  title: 'Registrador de dados com sensor I2C e memória SPI, da bancada ao portfólio',
  summary:
    'Escreva um driver de barramento I2C com tempo limite e recuperação, um driver robusto para um sensor de temperatura e umidade, um driver de memória flash SPI que respeita páginas e setores, e um console serial para descarregar os registros. Confira tudo com o analisador lógico e publique o projeto.',
  safety: 'baixa-tensao',
  duration: '10 a 14 horas, em quatro ou cinco sessões',
  tools: [
    'Computador com a ferramenta gratuita do fabricante da placa e o depurador da placa',
    'Analisador lógico de 8 canais (os mais baratos, de 24 MHz, bastam) e o programa PulseView, gratuito',
    'Multímetro',
    'Git e uma conta no GitHub; Python 3 no computador, para o script que lê os registros',
  ],
  materials: [
    'A mesma placa Cortex-M do módulo 38 (ou qualquer placa com I2C, SPI e UART)',
    'Módulo com sensor de temperatura e umidade I2C com CRC (da família SHT3x, SHT4x ou equivalente)',
    'Módulo de memória flash SPI NOR de 1 a 16 MB (da família 25Q, em módulo ou num adaptador SOIC-8)',
    'Dois resistores de 2,2 kΩ para os pull-ups do I2C (se o módulo do sensor não tiver) e um de 10 kΩ para o CS da memória',
    'Capacitores de 100 nF para desacoplar os módulos, protoboard e jumpers curtos',
  ],
  sections: [
    {
      title: 'Montagem e primeira captura',
      steps: [
        {
          id: 'ligacao',
          title: 'Ligue o sensor e a memória',
          items: [
            'Tudo em 3,3 V, alimentado pela placa. Confira se os módulos aceitam 3,3 V; alguns trazem regulador e pedem 5 V',
            'Sensor: SDA e SCL nos pinos do I2C1, com pull-ups de 2,2 kΩ para o 3,3 V (só se o módulo não tiver os próprios)',
            'Memória: SCK, MOSI e MISO nos pinos do SPI1, CS num GPIO comum com pull-up de 10 kΩ para o 3,3 V',
            'Um capacitor de 100 nF entre VCC e GND, junto de cada módulo',
            'Jumpers curtos no SPI: menos de 10 cm, se possível',
          ],
          measure: {
            what: 'Tensão em SDA, SCL e CS com a placa ligada e o firmware parado',
            expected: 'Perto de 3,3 V nos três: linhas paradas ficam em 1',
            how: 'Multímetro entre cada pino e o GND',
          },
          warning:
            'Não ligue um módulo de 5 V nos pinos de uma placa de 3,3 V sem conferir: um pull-up para 5 V no módulo coloca 5 V no pino do microcontrolador.',
        },
        {
          id: 'analisador',
          title: 'Ligue o analisador antes de escrever código',
          text: 'GND do analisador no GND da placa. Canais 0 e 1 em SCL e SDA; canais 2 a 5 em CS, SCK, MOSI e MISO; canal 6 num GPIO livre, que será o pino de depuração. No PulseView, adicione os decodificadores de I2C e de SPI (modo 0, CS ativo em 0) e amostre a 12 MHz ou mais.',
          tip: 'Salve a configuração do PulseView no repositório do projeto. Na próxima sessão, tudo volta em um clique.',
        },
        {
          id: 'varredura',
          title: 'Faça uma varredura do I2C',
          text: 'O primeiro firmware só tenta um START e o endereço de escrita para cada endereço de 0x08 a 0x77, e imprime na serial os que responderam ACK. O sensor deve aparecer em 0x44 ou 0x45.',
          measure: {
            what: 'Os endereços que respondem na varredura',
            expected: 'Um único endereço, 0x44 ou 0x45, conforme o pino ADDR do módulo',
            how: 'Console serial, conferido com o decodificador de I2C no analisador',
          },
        },
      ],
    },
    {
      title: 'Drivers',
      steps: [
        {
          id: 'i2c',
          title: 'Driver do barramento I2C com tempo limite',
          text: 'Funções i2c_escrever e i2c_ler que devolvem I2C_OK, I2C_ERRO_NACK ou I2C_ERRO_TEMPO. Toda espera por um bit de status tem um tempo limite contado pelo SysTick. Uma função i2c_recuperar gera até 9 pulsos no SCL como GPIO e um STOP, e é chamada no boot e depois de cada tempo limite.',
          tip: 'Teste a recuperação de propósito: reinicie a placa pelo depurador no meio de uma leitura, várias vezes, e confira se o sensor sempre volta.',
        },
        {
          id: 'sensor',
          title: 'Driver do sensor',
          text: 'Estrutura sht_t com o barramento e o endereço, sht_ler devolvendo um status e a medida em centésimos. Mande o comando de medida, espere o tempo do datasheet, leia 6 bytes, confira os dois CRCs e tente até 3 vezes.',
          measure: {
            what: 'O CRC do exemplo do datasheet',
            expected: 'crc8 de 0xBE 0xEF dá 0x92',
            how: 'Um teste no computador, antes de gravar a placa',
          },
        },
        {
          id: 'flash-id',
          title: 'Driver da memória: primeiro o ID',
          text: 'Leia o ID com o comando 0x9F no boot e confira o fabricante e a capacidade. Se vier 0x00 ou 0xFF, pare e avise na serial: a memória não está respondendo.',
          measure: {
            what: 'Os 3 bytes do ID',
            expected: 'Os valores da tabela de ID do datasheet da sua memória',
            how: 'Console serial e decodificador de SPI no analisador',
          },
        },
        {
          id: 'flash-gravar',
          title: 'Gravar, apagar e esperar',
          text: 'flash_apagar_setor, flash_gravar e flash_ler. A gravação divide os dados nas fronteiras de página de 256 bytes, manda WREN antes de cada página e espera o bit BUSY zerar, com tempo limite. Cada registro tem 8 bytes: número de sequência de 16 bits, temperatura, umidade, 1 byte reservado e um CRC-8 dos anteriores.',
          tip: 'Com registros de 8 bytes, 32 cabem exatamente numa página, e nenhum atravessa a fronteira. Escolher o tamanho do registro pensando na página simplifica o driver.',
        },
      ],
    },
    {
      title: 'A aplicação',
      steps: [
        {
          id: 'anel',
          title: 'Registro em anel',
          text: 'A cada 10 s, uma medida vira um registro. Os registros são gravados em sequência; quando um setor enche, o próximo é apagado antes. No boot, o firmware acha o último registro válido procurando o maior número de sequência com CRC certo, e continua dali.',
          measure: {
            what: 'O registro seguinte depois de um reset',
            expected: 'O número de sequência continua de onde parou, sem sobrescrever registros',
            how: 'Desligue e ligue a placa e descarregue os registros pelo console',
          },
        },
        {
          id: 'console',
          title: 'Console serial',
          text: 'Comandos de texto pela UART (ou CDC, se a placa tiver USB): "status", "descarregar" (manda os registros em CSV), "apagar" (pede confirmação) e "agora" (uma medida imediata). Reaproveite o parser do módulo 37.',
        },
        {
          id: 'falhas',
          title: 'Provoque as falhas',
          items: [
            'Solte o fio SDA com o firmware rodando: o console deve mostrar ERRO_NACK e a aplicação, manter o último valor bom',
            'Reinicie a placa no meio de uma leitura: a recuperação do barramento deve trazer o sensor de volta',
            'Tire o CS da memória: o boot deve avisar que o ID está errado, em vez de gravar no vazio',
          ],
          measure: {
            what: 'O pino de depuração durante uma leitura completa do sensor',
            expected: 'Um pulso de cerca de 16 ms, a cada 10 s',
            how: 'Analisador lógico no canal 6',
          },
        },
      ],
    },
    {
      title: 'Portfólio',
      steps: [
        {
          id: 'repositorio',
          title: 'Organize o repositório',
          items: [
            'Pastas drivers/ (i2c, sht, flash), app/ e tests/ (os testes do CRC e do sensor com barramento falso, compilados no computador)',
            'Um script em Python que lê o CSV do console e desenha um gráfico de temperatura e umidade',
            'O README com o esquema de ligação, o formato do registro e a lógica do anel',
          ],
        },
        {
          id: 'provas',
          title: 'Mostre as provas',
          text: 'No README, coloque capturas do analisador: a leitura do sensor decodificada, a gravação de uma página na memória e a recuperação do barramento travado. Um gráfico de 24 horas de medidas. E uma tabela com as falhas provocadas e o que o firmware fez em cada uma.',
          tip: 'Recrutadores de firmware procuram exatamente isto: um projeto com drivers próprios, tratamento de erro visível e medidas de instrumento. Uma captura de analisador vale mais que um parágrafo de explicação.',
        },
      ],
    },
  ],
});
