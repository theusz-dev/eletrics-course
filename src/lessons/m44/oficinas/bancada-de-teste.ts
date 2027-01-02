/**
 * Lesson 44.8: build an automated test bench for the data logger of lesson
 * 42.9 (or any board with a serial command interface) and publish it as a
 * portfolio project. Low voltage only (USB and bench supply up to 5 V).
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'bancada-de-teste',
  title: 'Bancada de teste automatizada para o registrador de dados',
  summary:
    'Monte uma bancada em que um script em Python liga a placa, mede o consumo, aciona um relé, conversa pela serial e gera um relatório com pytest, sem ninguém olhando. Teste o registrador de dados da aula 42.9 e publique a bancada como projeto de portfólio.',
  safety: 'baixa-tensao',
  duration: '6 a 10 horas, em três ou quatro sessões',
  tools: [
    'Computador com Python 3.10 ou mais novo, Git e um editor de código',
    'Uma conta no GitHub (gratuita)',
    'Multímetro, para conferir as medidas da bancada antes de confiar nelas',
    'A ferramenta de gravação da sua placa (esptool, STM32CubeProgrammer, PlatformIO ou a IDE do Arduino)',
  ],
  materials: [
    'A placa do registrador de dados da aula 42.9 ou, se ainda não a fez, a placa do parser da aula 37.11',
    'Uma segunda placa barata (Arduino Uno, ESP32 ou Raspberry Pi Pico) para servir de "instrumento"',
    'Um módulo de relé de 1 ou 2 canais com driver e diodo (módulo pronto para microcontrolador)',
    'Um módulo sensor de corrente INA219 ou INA226, ou uma fonte de bancada com interface USB, se tiver',
    'Opcional: um sensor de temperatura de referência (por exemplo DS18B20) para comparar com o da placa',
    'Cabos USB de dados, protoboard e jumpers',
  ],
  sections: [
    {
      title: 'Preparar o firmware para ser testado',
      steps: [
        {
          id: 'comandos',
          title: 'Dê ao firmware comandos de teste',
          text: 'Um firmware testável responde a perguntas simples pela serial. Acrescente ao registrador (ou ao parser) os comandos abaixo, todos com resposta de uma linha.',
          items: [
            'VERSAO: responde a string gerada pelo git describe (aula 44.6)',
            'REINICIA: volta ao estado inicial, para cada teste começar do zero',
            'CONTAGEM: quantas amostras foram gravadas desde o início',
            'TEMP: a última temperatura, em centésimos de °C',
            'LOG n: o bloco n do registro em hexadecimal, com o CRC no fim',
            'Uma mensagem PRONTO ao iniciar, para o script saber que a placa ligou',
          ],
          tip: 'Use o protocolo e o parser da aula 37.11: a mesma tabela de comandos, só com linhas novas.',
        },
        {
          id: 'versao',
          title: 'Carimbe a versão no build',
          text: 'Escreva o script versao.py da aula 44.6 e chame-o antes de compilar. Confira que VERSAO devolve exatamente o que git describe --tags --dirty mostra no terminal.',
        },
      ],
    },
    {
      title: 'Montar a bancada',
      steps: [
        {
          id: 'instrumento',
          title: 'Transforme a segunda placa num instrumento',
          text: 'Grave na segunda placa um firmware que fala um protocolo parecido com SCPI pela serial. Assim o seu script trata ela como trataria uma fonte ou um multímetro.',
          items: [
            '*IDN? responde o nome e a versão do instrumento',
            'MEAS:CURR? lê o INA219 e responde a corrente em ampères, com ponto',
            'RELE 1 ON e RELE 1 OFF acionam o relé',
            'MEAS:TEMP? lê o sensor de referência, se tiver',
          ],
          tip: 'Se você tem uma fonte de bancada com interface, use-a no lugar da medida de corrente: o script muda pouco.',
        },
        {
          id: 'ligacoes',
          title: 'Faça as ligações',
          items: [
            'O INA219 em série com o positivo da alimentação da placa testada',
            'O contato do relé 1 em série com a alimentação, depois do INA219, para cortar a energia',
            'Se a placa tiver botão, o contato do relé 2 em paralelo com ele',
            'O terra da placa testada ligado ao terra da placa instrumento',
            'As duas placas no computador por USB: cada uma aparece como uma porta serial',
          ],
          warning:
            'Use só alimentação de até 5 V. Não ligue nada desta bancada à rede elétrica: o módulo de relé aqui comuta só a alimentação de baixa tensão da placa.',
          measure: {
            what: 'Com o relé 1 fechado e a placa em repouso, a corrente pelo multímetro em série e pelo comando MEAS:CURR?',
            expected:
              'Os dois valores com menos de 5 % de diferença. Se não, corrija a calibração do INA219 antes de seguir.',
          },
        },
      ],
    },
    {
      title: 'Escrever os testes',
      steps: [
        {
          id: 'estrutura',
          title: 'Organize o repositório',
          items: [
            'bancada/instrumento.py: a classe que fala com a placa instrumento',
            'bancada/placa.py: a função enviar() robusta da aula 44.2',
            'testes/conftest.py: as fixtures de porta, instrumento e placa, com opções --porta e --instrumento',
            'testes/test_logger.py: os testes',
            'requirements.txt, pytest.ini, README.md e LICENSE',
          ],
        },
        {
          id: 'testes',
          title: 'Escreva os seis testes da aula',
          items: [
            'test_versao: VERSAO igual à versão esperada, passada por opção',
            'test_consumo_acordada e test_consumo_dormindo, com mínimo e máximo',
            'test_temperatura: diferença para a referência dentro de ±0,5 °C',
            'test_amostragem: 9 a 11 amostras em 10 s medidos pelo relógio do computador',
            'test_queda_de_energia: cortar a energia pelo relé durante uma gravação, religar e conferir o CRC de todos os blocos',
          ],
          tip: 'Repita o teste de queda de energia 50 vezes, com o corte em momentos diferentes (random.uniform). Um defeito que aparece uma vez em 30 só aparece assim.',
        },
        {
          id: 'seguro',
          title: 'Deixe a bancada segura contra falhas',
          text: 'A fixture do instrumento abre o relé (placa desligada) depois do yield. Rode a bateria, puxe um cabo no meio e confira que a placa termina desligada e o relatório mostra o erro.',
        },
        {
          id: 'relatorio',
          title: 'Gere o relatório',
          text: 'Rode pytest -v --junitxml=relatorio.xml e, se quiser uma página, instale pytest-html e use --html=relatorio.html. Guarde também um CSV com cada medida.',
          measure: {
            what: 'pytest -v --junitxml=relatorio.xml testes/',
            expected:
              '6 passed numa placa boa. Depois, provoque um defeito de cada vez e veja o teste certo falhar.',
          },
        },
      ],
    },
    {
      title: 'Portfólio',
      steps: [
        {
          id: 'defeitos',
          title: 'Prove que a bancada pega defeitos',
          text: 'Uma bancada que só mostra verde não prova nada. Provoque cada defeito e guarde o relatório de cada um.',
          items: [
            'Grave uma versão antiga: test_versao falha',
            'Deixe um LED de depuração aceso ou desligue o sono: test_consumo_dormindo falha',
            'Mude o divisor do timer da amostragem: test_amostragem falha',
            'Tire a marcação de bloco válido do código de gravação: test_queda_de_energia falha em algumas repetições',
          ],
        },
        {
          id: 'readme',
          title: 'Escreva o README',
          items: [
            'Uma foto da bancada com cada peça identificada e um diagrama das ligações',
            'A tabela dos testes: o que cada um mede, o limite e por que esse limite',
            'Um relatório de placa boa e um de cada defeito provocado',
            'Como rodar: criar o ambiente virtual, instalar, escolher as portas e rodar o pytest',
            'Limitações: precisão do INA219, o que a bancada não testa',
          ],
        },
      ],
    },
  ],
});
