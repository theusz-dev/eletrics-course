/**
 * Lesson 31.10: a home station that receives images from weather satellites
 * at 137 MHz: a V dipole on a PVC mast, coaxial cable, a USB SDR receiver and
 * a computer with prediction and decoding software. Receive only.
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'estacao-meteorologica',
  title: 'Montar uma estação para satélites meteorológicos',
  summary:
    'Monte um dipolo em V para 137 MHz, ligue-o a um receptor SDR USB e receba as imagens que os satélites meteorológicos de órbita polar transmitem ao passar sobre a sua casa.',
  safety: 'baixa-tensao',
  duration: '2 a 3 horas, mais a espera pela passagem',
  tools: [
    'Serrote ou arco de serra, furadeira e brocas',
    'Ferro de solda, solda e alicate de corte',
    'Multímetro',
    'Trena e transferidor (ou um gabarito de papelão de 120°)',
  ],
  materials: [
    'Duas varetas ou tubos de alumínio de 6 mm a 10 mm, com pelo menos 53 cm cada',
    'Uma caixa de passagem de PVC pequena e um cano de PVC de 25 mm para o mastro',
    'Cabo coaxial de 50 Ω ou 75 Ω, o mais curto possível (até uns 10 m), com conector para o receptor',
    'Receptor SDR USB de baixo custo, com cabo de extensão USB',
    'Filtro rejeita-FM (88 MHz a 108 MHz), se morar perto de torres de FM',
    'Parafusos, porcas, arruelas e terminais de olhal',
    'Fita autofusão',
    'Computador com programas livres de previsão de passagens e de decodificação de imagens',
  ],
  sections: [
    {
      title: 'A antena',
      steps: [
        {
          id: 'cortar',
          title: 'Corte os dois braços com 53 cm',
          text: [
            'Em 137 MHz, um quarto de onda tem 54,7 cm; a vareta grossa pede um pouco menos. Corte as duas com 53 cm, medidos do ponto em que entram na caixa até a ponta.',
            'Lixe as pontas e a região do parafuso, para o contato ficar limpo.',
          ],
          model: { part: 'v-dipole' },
        },
        {
          id: 'montar-v',
          title: 'Monte o V a 120° na caixa',
          items: [
            'Fure a caixa e prenda as duas varetas na horizontal, abertas a 120°, sem encostar uma na outra',
            'Ligue o vivo do cabo coaxial a uma vareta e a malha à outra, com terminal de olhal sob o parafuso',
            'Feche a caixa e vede a entrada do cabo com fita autofusão',
            'Prenda a caixa no alto do cano de PVC',
          ],
          tip: 'Antes de fechar, meça com o multímetro: vivo e malha não podem ter continuidade entre si (as varetas não se tocam).',
        },
        {
          id: 'instalar',
          title: 'Instale com céu livre, longe da rede elétrica',
          text: 'Escolha um ponto com céu livre em quase toda a volta: um quintal aberto, uma laje com parapeito. Aponte a abertura do V para o norte ou para o sul, a direção em que passam os satélites de órbita polar.',
          warning:
            'Nada de antena perto dos fios do poste ou da entrada de energia da casa, nem de subir em telhado sem escada amarrada, cinto e outra pessoa junto. Em tempestade, desconecte o cabo do receptor e deixe-o do lado de fora.',
        },
      ],
    },
    {
      title: 'O receptor',
      steps: [
        {
          id: 'ligar',
          title: 'Ligue o cabo ao receptor SDR',
          text: 'Use o cabo de extensão USB para deixar o receptor longe do computador e das fontes. Se houver torres de FM por perto, ponha o filtro rejeita-FM entre a antena e o receptor.',
          measure: {
            what: 'Piso de ruído no programa do SDR, em 137 MHz, com e sem a antena ligada',
            expected:
              'O piso sobe uns 3 dB com a antena ligada, típico. Se não mudar nada, o sinal não está chegando: confira o cabo e o conector.',
          },
        },
        {
          id: 'fm',
          title: 'Confira se o receptor aguenta as rádios FM',
          text: 'Sintonize a faixa de 88 MHz a 108 MHz e veja as rádios. Se aparecerem picos espalhados por toda parte, ou o programa indicar saturação, reduza o ganho ou use o filtro.',
        },
        {
          id: 'hora',
          title: 'Acerte o relógio e atualize as órbitas',
          text: 'Sincronize o relógio do computador pela internet e atualize, no programa de previsão, os elementos das órbitas e a lista de satélites e frequências ativos.',
          tip: 'Escolha passagens com elevação máxima acima de uns 30°: são mais longas e passam por cima dos obstáculos.',
        },
      ],
    },
    {
      title: 'Receber uma passagem',
      steps: [
        {
          id: 'gravar',
          title: 'Grave a passagem inteira',
          text: 'Uns minutos antes do horário previsto, comece a gravar na frequência do satélite, com a largura de banda que o programa de decodificação pede. Deixe gravando até o satélite se pôr.',
          measure: {
            what: 'Sinal do satélite no espectro, no meio da passagem',
            expected:
              'Uma faixa larga, uns 15 dB acima do ruído, escorregando alguns kHz para baixo ao longo da passagem, por causa do Doppler.',
          },
        },
        {
          id: 'decodificar',
          title: 'Decodifique a imagem',
          text: 'Abra a gravação no programa de decodificação. A imagem sai em faixas, de um horizonte ao outro, com a sua região no meio. Trechos com ruído aparecem como linhas falhadas.',
        },
        {
          id: 'anotar',
          title: 'Anote os valores de referência',
          items: [
            'Piso de ruído com e sem a antena',
            'Altura do sinal acima do ruído numa passagem alta',
            'Ganho do receptor usado',
            'Em que direção o sinal falha, se falhar',
          ],
          tip: 'São esses números que vão dizer, no dia em que a estação não receber nada, onde procurar.',
        },
      ],
    },
  ],
});
