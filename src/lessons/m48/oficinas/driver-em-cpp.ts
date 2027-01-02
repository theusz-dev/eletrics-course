/**
 * Lesson 48.8: rewrite the I2C temperature sensor driver in C++, test it on
 * the computer with a fake bus, and prove with arm-none-eabi-size that it
 * is not bigger than the C version. Low voltage only (USB power, 3,3 V sensor).
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'driver-em-cpp',
  title: 'Driver do sensor de temperatura em C++, com testes e medição de tamanho',
  summary:
    'Reescreva em C++ moderno o driver de um sensor de temperatura I2C: barramento como parâmetro de template, erros com std::expected, nada de heap nem exceções, testes no computador com um dublê e uma tabela no README provando que a flash não cresceu em relação ao C.',
  safety: 'baixa-tensao',
  duration: '4 a 8 horas, em duas ou três sessões',
  tools: [
    'Computador com g++ 12 ou mais novo (Linux, macOS ou WSL no Windows) e CMake',
    'Arm GNU Toolchain (arm-none-eabi-g++), gratuita, ou a que vem com a IDE da sua placa',
    'Git e uma conta no GitHub (gratuita)',
    'Um terminal serial',
    'Analisador lógico barato (opcional, para ver a transação I2C)',
  ],
  materials: [
    'Uma placa com Cortex-M: placa de estudo com STM32 (Nucleo ou Black Pill), Raspberry Pi Pico ou similar',
    'Um módulo de sensor de temperatura I2C de 3,3 V no estilo do LM75 ou do TMP102',
    'Dois resistores de 4,7 kΩ para o pull-up de SDA e SCL, se o módulo não tiver',
    'Protoboard e jumpers',
  ],
  sections: [
    {
      title: 'A referência em C',
      steps: [
        {
          id: 'repositorio',
          title: 'Crie o repositório',
          text: 'Um repositório novo com duas implementações lado a lado, para a comparação ficar à vista de quem avalia.',
          items: [
            'c/termometro.h e c/termometro.c: o driver em C (o seu do 40.9, ou o da aula)',
            'cpp/termometro.hpp: o driver em C++, só cabeçalho',
            'test/: os testes que rodam no computador',
            'placa/: main.c e main.cpp, um para cada versão, e o startup da sua placa',
            'CMakeLists.txt com os alvos de teste e os dois firmwares; README.md e LICENSE',
          ],
        },
        {
          id: 'medir-c',
          title: 'Meça o firmware em C',
          text: 'Compile o firmware em C com as opções de produção e anote as três colunas. Elas são a meta: o C++ não pode passar delas.',
          measure: {
            what: 'arm-none-eabi-size build/termometro_c.elf',
            expected:
              'Três números (text, data e bss). Na simulação da aula, com log por snprintf, a flash deu 5.153 bytes e a RAM 664.',
          },
          tip: 'Use as mesmas opções nos dois: -Os, -ffunction-sections, -fdata-sections, --gc-sections e newlib-nano. Comparar -O0 com -Os não diz nada.',
        },
      ],
    },
    {
      title: 'O driver em C++',
      steps: [
        {
          id: 'interface',
          title: 'Escreva o concept do barramento',
          text: 'Um concept BarramentoI2C que exige bool ler(uint8_t endereco, uint8_t registrador, std::span<uint8_t> destino). O termômetro é template <BarramentoI2C B> e guarda o barramento com [[no_unique_address]].',
        },
        {
          id: 'erros',
          title: 'Trate os erros sem exceções',
          items: [
            'enum class Erro { Nack, Tempo, ForaDaFaixa }',
            'centesimos() devolve std::expected<int32_t, Erro> (ou uma classe Resultado, em C++17) e é [[nodiscard]]',
            'Nenhum new, nenhum std::vector, nenhum std::string: histórico em std::array e log em snprintf',
            'Compile com -fno-exceptions -fno-rtti -Wall -Wextra -Werror',
          ],
        },
        {
          id: 'testes',
          title: 'Teste no computador com um dublê',
          text: 'Um BarramentoFalso devolve os bytes que cada teste mandar. Escreva pelo menos estes testes, com GoogleTest, Catch2, doctest ou asserts simples:',
          items: [
            '25,00 °C (0x19 0x00), 0 °C (0x00 0x00) e o máximo positivo',
            '−10,00 °C (0xF6 0x00) e −0,0625 °C (0xFF 0xF0): pegam o defeito do uint16_t',
            'NACK e tempo esgotado devolvem o Erro certo',
            'O driver lê o registrador 0x00 no endereço certo (o dublê registra o que recebeu)',
          ],
          measure: {
            what: 'g++ -std=c++20 -Wall -Wextra -Werror -fsanitize=undefined,address test/*.cpp -o teste && ./teste',
            expected: 'Nenhum aviso, nenhum "runtime error" e todos os testes passando.',
          },
        },
        {
          id: 'medir-cpp',
          title: 'Meça e compare',
          text: 'Compile o firmware em C++ com as mesmas opções e compare com a meta. Se passou, descubra por quê antes de continuar.',
          measure: {
            what: 'arm-none-eabi-size build/termometro_c.elf build/termometro_cpp.elf',
            expected: 'Flash e RAM do C++ iguais ou menores que as do C.',
          },
          items: [
            'Procure no .map por malloc, _sbrk, __cxa_throw e _Unwind: nenhum deles pode aparecer',
            'Funções auxiliares fora de classe precisam ser static ou ficar num namespace anônimo, como no C; sem isso, o compilador as mantém inteiras',
            'arm-none-eabi-nm -S --size-sort -C mostra as maiores funções de cada versão',
          ],
        },
      ],
    },
    {
      title: 'Na placa',
      steps: [
        {
          id: 'ligar',
          title: 'Ligue o sensor',
          items: [
            'VCC do módulo no 3,3 V da placa e GND no GND',
            'SDA e SCL nos pinos de I2C da placa, com pull-up de 4,7 kΩ para 3,3 V se o módulo não tiver',
            'Pinos de endereço do sensor no GND, para o endereço 0x48',
            'Não ligue o módulo em 5 V se a placa trabalha em 3,3 V',
          ],
          measure: {
            what: 'Tensão em SDA e em SCL com a placa ligada e parada',
            expected: 'Perto de 3,3 V: os pull-ups estão funcionando.',
          },
        },
        {
          id: 'rodar',
          title: 'Rode as duas versões',
          text: 'Grave o firmware em C, anote as leituras pela serial, grave o em C++ e compare. Aqueça o sensor com o dedo e veja os dois subirem igual.',
          tip: 'Para testar o valor negativo na placa, um saco de gelo serve. Proteja a placa da umidade.',
        },
        {
          id: 'falhas',
          title: 'Provoque falhas',
          items: [
            'Tire o fio de SDA com o firmware rodando: a serial precisa mostrar o erro de NACK, não um número',
            'Ponha o fio de volta: as leituras voltam sozinhas',
            'Mude o endereço no código para 0x49: o erro precisa aparecer desde a primeira leitura',
          ],
          warning:
            'Se a placa travar quando o fio sai, há uma espera sem tempo limite no driver do barramento. Corrija antes de publicar.',
        },
      ],
    },
    {
      title: 'Portfólio',
      steps: [
        {
          id: 'readme',
          title: 'Escreva o README',
          items: [
            'Uma tabela com flash e RAM das duas versões, com as opções de compilação exatas',
            'O que você usou de C++ e o que desligou, e por quê (uma linha para cada)',
            'Como rodar os testes e o que cada um protege',
            'Uma foto da placa com o sensor e um trecho da saída serial',
            'Limitações conhecidas e próximos passos',
          ],
        },
        {
          id: 'ci',
          title: 'Automatize a comparação',
          text: 'No CI (GitHub Actions, por exemplo), compile os testes e os dois firmwares a cada push, rode os testes e falhe se a flash do C++ passar da do C. O M45 detalha esse passo.',
        },
      ],
    },
  ],
});
