/**
 * Lesson 47.10: a Linux gateway that reads Modbus RTU meters over RS-485 and
 * a Bluetooth Low Energy sensor and publishes to MQTT, built as a portfolio
 * project. Low voltage only: the board, USB power and 12 V meters or a
 * microcontroller acting as a Modbus slave. Never connect the RS-485 bus to
 * a meter installed in a live panel on the bench.
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'gateway-linux',
  title: 'Gateway Linux para sensores, do Buildroot ao serviço com atualização A/B',
  summary:
    'Monte uma imagem Linux sob medida para uma placa, ligue um barramento RS-485 e um sensor Bluetooth, escreva o serviço que lê os dados e publica em MQTT com fila para quando a internet cair, e prepare a atualização A/B. Publique tudo como projeto de portfólio.',
  safety: 'baixa-tensao',
  duration: '15 a 25 horas, em várias sessões',
  tools: [
    'Computador com Linux ou WSL2, 8 GB de RAM e uns 30 GB livres para o Buildroot',
    'Adaptador USB-serial de 3,3 V para o console da placa',
    'Leitor de cartão microSD e um programa de gravação (dd, bmaptool ou Etcher)',
    'Git, uma conta no GitHub e um broker MQTT no computador (Mosquitto)',
    'Multímetro; um analisador lógico barato ajuda a ver o RS-485',
  ],
  materials: [
    'Uma placa Linux com ARM de 64 bits, console serial e pinos de UART: Raspberry Pi 3, 4 ou 5, BeagleBone, Orange Pi ou similar',
    'Cartão microSD de 8 GB ou mais, de boa qualidade',
    'Módulo transceptor RS-485 de 3,3 V com pino de direção (DE/RE), ou um adaptador USB-RS485',
    'Um escravo Modbus RTU: um medidor de baixa tensão de bancada ou um microcontrolador com o firmware do M50, alimentado por 5 V ou 12 V',
    'Um sensor Bluetooth Low Energy de temperatura (um ESP32 anunciando dados serve)',
    'Cabo de par trançado e dois resistores de 120 Ω para a terminação',
  ],
  sections: [
    {
      title: 'A imagem',
      steps: [
        {
          id: 'repositorio',
          title: 'Crie o repositório do produto',
          text: 'Um repositório com o Buildroot como submódulo numa versão LTS e uma external tree sua. Tudo o que define a imagem fica no Git.',
          items: [
            'buildroot/: submódulo numa versão LTS (as de fevereiro)',
            'configs/gateway_defconfig',
            'board/gateway/: overlay, genimage.cfg e post-image.sh',
            'package/gateway-app/: a aplicação como pacote do Buildroot',
            'app/: o código da aplicação, com testes que rodam no computador',
            'README.md e LICENSE',
          ],
        },
        {
          id: 'primeira-imagem',
          title: 'Faça a primeira imagem e veja o boot',
          text: 'Parta do defconfig da sua placa, acrescente Dropbear, i2c-tools, libgpiod, Mosquitto (cliente) e BlueZ, grave o sdcard.img e acompanhe o boot pelo console serial.',
          measure: {
            what: 'Tempo do ligar até o login, pelos carimbos de tempo do console',
            expected:
              'Poucos segundos com BusyBox ou um sistema enxuto; anote o número para o README.',
          },
          tip: 'Ligue só GND, TX e RX do adaptador. Nunca o fio de alimentação dele.',
        },
        {
          id: 'particoes',
          title: 'Divida a memória',
          text: 'No genimage.cfg, crie boot, sistema A, sistema B e dados. Monte a raiz somente leitura (ro nos bootargs) e a partição de dados em /data.',
          warning:
            'Confira o dispositivo antes de gravar o cartão com dd. Um of=/dev/sdX errado apaga o disco do seu computador.',
        },
      ],
    },
    {
      title: 'O hardware',
      steps: [
        {
          id: 'uart',
          title: 'Ligue a UART do RS-485 no device tree',
          text: 'Ative a UART livre com status = "okay", os pinos certos e o modo RS-485 com o pino de direção (ou use o adaptador USB-RS485, que já faz isso). Confira com ls /dev/tty* e dmesg.',
          items: [
            'A e B do transceptor nos A e B do escravo; GND comum',
            'Terminação de 120 Ω nas duas pontas do cabo',
            'Transceptor de 3,3 V: os pinos da placa não aceitam 5 V',
          ],
          measure: {
            what: 'Tensão entre A e B com o barramento parado',
            expected:
              'Algumas centenas de milivolts, com a polarização do transceptor; perto de zero indica barramento sem polarização.',
          },
        },
        {
          id: 'modbus',
          title: 'Leia o escravo Modbus',
          text: 'Com a libmodbus ou o pymodbus, leia um registrador do escravo a 9.600 ou 19.200 bit/s. Sem resposta, confira com o analisador lógico se a linha volta para recepção depois da pergunta.',
        },
        {
          id: 'ble',
          title: 'Receba o sensor Bluetooth',
          text: 'Com o BlueZ, encontre o sensor (bluetoothctl scan on) e leia os anúncios ou uma característica GATT com a temperatura.',
        },
      ],
    },
    {
      title: 'O serviço',
      steps: [
        {
          id: 'aplicacao',
          title: 'Escreva a aplicação',
          items: [
            'Lê o Modbus e o sensor BLE a cada 10 s',
            'Publica em MQTT com tópicos como gateway/<id>/medidor/1/potencia',
            'Guarda numa fila em /data/gateway quando o broker não responde, e esvazia quando volta',
            'Avisa o watchdog do systemd (sd_notify) a cada volta do laço',
            'Roda como um usuário próprio, nos grupos dialout e bluetooth',
          ],
        },
        {
          id: 'unidade',
          title: 'Instale a unidade do systemd',
          text: 'Use After=network-online.target, Restart=on-failure, RestartSec=5, WatchdogSec=30 e ProtectSystem=strict, como na aula 47.9.',
          measure: {
            what: 'Mate o processo com kill -9 e puxe o cabo de rede por 5 minutos',
            expected:
              'O serviço volta em 5 s; as leituras do período sem rede chegam ao broker quando o cabo volta.',
          },
        },
        {
          id: 'ab',
          title: 'Atualização A/B (avançado)',
          text: 'Integre o RAUC ou o SWUpdate com o U-Boot: bootcount, bootlimit e altbootcmd. Gere um pacote assinado, atualize pela rede e teste com uma versão propositalmente quebrada.',
          warning:
            'Teste o rollback antes de confiar nele. Corte a energia em cada passo da atualização pelo menos uma vez.',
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
            'Diagrama de blocos: placa, RS-485, BLE, broker, com fotos da montagem',
            'Como gerar a imagem do zero (os comandos exatos) e quanto ela ocupa',
            'O layout das partições e o porquê de cada uma',
            'A unidade do systemd e o que acontece em cada falha: processo morto, rede caída, queda de energia',
            'Medições: tempo de boot, memória usada, consumo da placa',
            'Limitações e próximos passos (TLS, assinatura, frota)',
          ],
        },
        {
          id: 'ci',
          title: 'Automatize o build',
          text: 'Um fluxo de CI que gera a imagem a partir do defconfig e guarda o sdcard.img como artefato mostra reprodutibilidade, a qualidade que mais pesa numa vaga de Linux embarcado. O M45 detalha esse passo.',
        },
      ],
    },
  ],
});
