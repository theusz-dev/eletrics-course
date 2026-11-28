/**
 * Workshop of lesson 17.7 (`<Workshop id="montar-lampada-esp32" />`): build
 * the smart lamp on the bench at low voltage first, then put it in a box on
 * the mains, in the safe order.
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'montar-lampada-esp32',
  title: 'Montar a lâmpada com ESP32 e relé',
  summary:
    'Testar o programa na bancada, com o relé comandando um LED, gravar e testar pelo celular; depois montar a caixa com a fonte de 5 V, separar a parte da rede da parte de baixa tensão e ligar à lâmpada com o disjuntor desligado.',
  safety: 'rede',
  duration: '3 a 4 horas',
  tools: [
    'Computador com a IDE do Arduino (com o pacote da ESP32) e cabo USB',
    'Multímetro com tensão CA (V~), tensão CC e continuidade',
    'Chaves de fenda pequenas, alicate de corte e desencapador',
    'Protoboard e jumpers para o teste na bancada',
  ],
  materials: [
    'Placa ESP32 DevKit',
    'Módulo relé de 1 canal, 5 V, com contato de 10 A e, de preferência, optoacoplador',
    'Fonte de 127/220 V para 5 V, de 3 W ou mais, fechada (módulo encapsulado)',
    'Caixa plástica com tampa e trilho ou furos de fixação, e bornes para os fios da rede',
    'Fusível de vidro de 1 A com porta-fusível para a entrada da fonte',
    'Fio de 1,5 mm² para a parte da rede e fios finos para a baixa tensão',
  ],
  sections: [
    {
      title: 'Na bancada, sem rede',
      steps: [
        {
          id: 'gravar',
          title: 'Grave o programa e teste pelo USB',
          text: 'Ligue a ESP32 ao computador, ponha o nome e a senha da sua rede Wi-Fi no programa da aula e grave. No monitor serial, anote o endereço IP que ela recebe.',
        },
        {
          id: 'testar-rele',
          title: 'Teste o relé sem carga',
          text: 'Ligue o módulo relé ao VIN (5 V do USB), ao GND e ao GPIO 23. Abra o endereço da placa no celular e toque em "Ligar": o relé deve estalar e o LED dele acender. Teste também um jumper entre o GPIO 4 e o GND, no lugar do interruptor.',
          measure: {
            what: 'Continuidade entre o COM e o NA do relé',
            expected: 'Bip com o relé ligado; sem bip com ele desligado',
          },
          model: { part: 'relay-module', props: { on: true } },
        },
      ],
    },
    {
      title: 'Montar a caixa',
      steps: [
        {
          id: 'separar',
          title: 'Separe a rede da baixa tensão',
          text: 'Na caixa, a fonte e os bornes da rede ficam de um lado; a ESP32, do outro. Os fios da rede passam longe dos pinos da ESP32 e nunca por cima dela. Prenda tudo: nada solto dentro da caixa.',
          warning:
            'Muitos módulos relé baratos têm as trilhas da rede a poucos milímetros das de 5 V. Não encoste nada na parte de baixo do módulo e não deixe a placa apoiada em metal.',
        },
        {
          id: 'fonte',
          title: 'Ligue a fonte com o fusível',
          text: 'A fase da entrada passa pelo fusível de 1 A e vai à entrada L da fonte; o neutro vai à entrada N. A saída de 5 V vai ao VIN da ESP32 e ao VCC do relé; o GND, aos dois GND.',
        },
      ],
    },
    {
      title: 'Ligar na rede',
      steps: [
        {
          id: 'desligar',
          title: 'Desligue o disjuntor e confirme a ausência de tensão',
          text: 'Desligue o disjuntor do circuito, prenda-o com fita, teste o instrumento numa tomada energizada e meça todos os fios do ponto de luz.',
          measure: {
            what: 'Entre todos os fios do ponto de luz',
            expected: '0 V em todas as combinações',
          },
        },
        {
          id: 'ligar',
          title: 'Ligue a lâmpada pelo relé',
          text: 'A fase da rede vai ao COM do relé (e à entrada da fonte); o NA vai ao retorno, que chega ao contato central do soquete. O neutro vai direto à rosca do soquete e à fonte. O interruptor da parede vai entre o GPIO 4 e o GND, com fio de baixa tensão separado.',
          warning:
            'O interruptor antigo não pode continuar na fase: ele desligaria a placa junto. E os fios dele agora levam 3,3 V; não os misture no mesmo borne com a rede.',
        },
        {
          id: 'testar',
          title: 'Feche, religue e teste',
          text: 'Feche a caixa antes de religar. Teste pelo celular e pelo interruptor, em todas as posições. Com a lâmpada apagada, confirme que não há tensão no contato central do soquete.',
          measure: {
            what: 'Tensão entre o contato central do soquete e o neutro, com a lâmpada apagada',
            expected: '0 V (o relé corta a fase)',
          },
        },
      ],
    },
  ],
});
