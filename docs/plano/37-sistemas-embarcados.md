# Sistemas embarcados, firmware e IoT (M37 a M53)

Plano de janeiro de 2027, no mesmo formato das trilhas de `06-especializacoes.md`. Os ids dos módulos e das aulas estão em `src/course/curriculum.ts`.

A trilha é a maior do curso: **17 módulos e 152 aulas novas**, pensada para quem quer trabalhar com firmware, sistemas embarcados e IoT. O curso passa de 37 para 54 módulos e de 295 para 447 aulas.

- **Núcleo (M37 a M45):** o que as vagas de firmware júnior e pleno pedem, na ordem em que um assunto apoia o seguinte.
- **Aprofundamentos (M46 a M53):** direções que o mercado paga bem. Cada um diz qual módulo do núcleo pede.
- **Portfólio:** a oficina que fecha cada módulo é um projeto de portfólio. A aula entrega o enunciado, os critérios de "pronto", a estrutura do repositório e um modelo de README com esquema, medições e testes, para o aluno publicar no GitHub o projeto que fez na própria placa.

**Para quem.** Quem programou "um pouco na faculdade" e quer chegar ao nível de uma vaga de firmware. O M37 não supõe experiência em C além de variáveis, `if`, laços e funções; a aula 12.5 cobre esse mínimo, e o 37.1 revisa o que faltar.

## Os módulos

| Ordem | Módulo | Aulas | Pede | O que a pessoa consegue fazer no fim |
|---|---|---|---|---|
| 1 | M37 · Linguagem C para embarcados | 11 | 12.5 | Ler e escrever C de firmware: tipos de tamanho fixo, bits, ponteiros, memória, `volatile`, structs de registradores, buffer circular e código sem comportamento indefinido |
| 2 | M38 · Firmware em ARM Cortex-M | 10 | M37 | Programar um microcontrolador pelos registradores, sem biblioteca: do reset ao `main`, clock, GPIO, interrupções, timers, ADC com DMA, baixo consumo e watchdog |
| 3 | M39 · Hardware para quem escreve firmware | 9 | M38 | Ler o esquema de uma placa, entender alimentação, clock, reset e boot, medir com osciloscópio e fazer o bring-up de uma placa nova |
| 4 | M40 · Protocolos e drivers | 9 | M39 | Escrever e depurar drivers de UART, RS-485, I2C, SPI e CAN a partir da folha de dados, com o analisador lógico |
| 5 | M41 · Arquitetura de firmware | 9 | M40 | Organizar um firmware em camadas, com HAL, máquinas de estado hierárquicas, eventos, interfaces, tratamento de erros e logs |
| 6 | M42 · Sistemas operacionais de tempo real | 9 | M41 | Dividir um firmware em tarefas com FreeRTOS, usar filas, semáforos e mutex, e achar deadlock, inversão de prioridade e estouro de pilha |
| 7 | M43 · IoT profissional com ESP32 | 10 | M42 | Fazer um dispositivo conectado de verdade: Wi-Fi e BLE robustos, MQTT em produção, TLS, atualização remota com rollback, rede celular e anos de bateria |
| 8 | M44 · Python para testes e automação | 8 | M40 | Conversar com a placa por script, testar o firmware automaticamente com pytest e montar uma bancada de teste com instrumentos |
| 9 | M45 · Prática profissional e carreira | 8 | M37 a M44 | Depurar com SWD, testar firmware no computador, usar Git e CI, levar um protótipo a produto, montar o portfólio e passar numa entrevista |
| 10 | M46 · Assembly ARM e arquitetura do processador | 9 | M38 | Ler o assembly que o compilador gera, entender pipeline, pilha e interrupções por dentro, contar ciclos e otimizar |
| 11 | M47 · Linux embarcado | 10 | M40 | Montar um sistema Linux para uma placa: toolchain cruzada, Buildroot, Yocto, device tree, driver do kernel e atualização A/B |
| 12 | M48 · C++ moderno para embarcados | 8 | M41 | Usar C++ no microcontrolador sem pagar caro: RAII, templates, `constexpr`, registradores com tipos, sem heap e sem exceções |
| 13 | M49 · Zephyr e LoRaWAN | 9 | M42, M43 | Fazer firmware com Zephyr (Kconfig, devicetree, threads, drivers) e um sensor LoRaWAN que dura anos numa pilha |
| 14 | M50 · Redes industriais no firmware | 8 | M40 | Fazer um dispositivo industrial: RS-485 robusto, Modbus RTU e TCP, CANopen e a visão das redes Ethernet industriais |
| 15 | M51 · Segurança de firmware | 9 | M43 | Proteger um dispositivo: modelo de ameaças, criptografia, boot seguro, chaves, porta de depuração travada e atualização assinada |
| 16 | M52 · Engenharia reversa de firmware | 8 | M46, M51 | Entender uma placa e um firmware sem documentação, nas próprias placas: achar portas, ler a flash e analisar o binário no Ghidra |
| 17 | M53 · Sistemas críticos | 8 | M41, M42 | Entender como se faz firmware que não pode falhar: segurança funcional, MISRA C, análise estática, rastreabilidade e estado seguro |

## Base que já existe, e que a trilha não repete

| Assunto | Onde já está | Como a trilha usa |
|---|---|---|
| Binário, portas, pull-up, debounce, flip-flops | M11 (11.1 a 11.4) | Pré-requisito do M37 |
| Conversão AD, PWM, Nyquist | 11.6 | Base do 38.7 e do 38.8 |
| Microcontrolador, GPIO, `setup()` e `loop()`, `millis()` | 12.1, 12.5 | Ponto de partida do M37; o M38 mostra o que a biblioteca do Arduino esconde |
| Máquinas de estado | 12.2 | O 37.9 implementa em C; o 41.3 chega às hierárquicas |
| Sensores e atuadores | 12.3, 12.4 | Exemplos dos drivers do M40 |
| Osciloscópio, multímetro, protoboard | 03.1 a 03.6 | O M39 aplica ao firmware (tempo de ISR, consumo, bring-up) |
| Leitura de placas e esquemas, solda | M14, M24 | O M39 lê o esquema do ponto de vista do firmware |
| MQTT, Home Assistant, ESPHome | 21.2, 21.3 | O 43.4 vai para QoS, sessões, tópicos e falhas em produção |
| Rede CAN (elétrica, terminação, quadros) | 22.7 | O 40.5 trata do firmware: bit timing, filtros e erros |
| Modbus e redes do CLP | 29.8 | O M50 faz o lado do dispositivo |
| Wi-Fi, rádio e propagação | 13.4, M28, 30.6 | O M43 e o M49 ficam no firmware e no consumo |
| IA no microcontrolador, quantização, sono profundo | M32 | O 43.8 cita a 32.8 em vez de repetir |
| Segurança de máquinas, NR-12 | 19.7 | Base do M53 |

## M37 · Linguagem C para embarcados (`m37-c-para-embarcados`)

| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 37.1 | Do código ao chip: compilar, ligar e gravar | Revisão rápida de C (variáveis, funções, `if`, laços), pré-processador, compilador, montador e ligador; `.o`, `.elf`, `.hex` e `.bin`; toolchain GCC para ARM; `make`; compilação cruzada; como praticar de graça no computador | Linha de montagem do código: um programa curto passando pelas quatro etapas, com o arquivo gerado em cada uma |
| 37.2 | Tipos de tamanho fixo, estouro e conversões | `int` muda de tamanho entre placas, `stdint.h`, com e sem sinal, complemento de dois, estouro, promoção inteira, conversões implícitas, ponto fixo no lugar de `float` | Calculadora de bits: o mesmo número em `uint8_t`, `int8_t`, `uint16_t` e `int32_t`, com o estouro acontecendo |
| 37.3 | Bits, máscaras e registradores | `&`, `\|`, `^`, `~`, `<<` e `>>`; ligar, desligar, inverter e testar um bit; campos de vários bits; ler-modificar-escrever | Registrador de 32 bits clicável: cada operação mostra a máscara, o resultado e o pino reagindo |
| 37.4 | Ponteiros e endereços | O que é um endereço, `&` e `*`, ponteiro para registrador, ponteiro e vetor, aritmética de ponteiros, `NULL`, passagem por referência | Memória em fileira de caixas: seguir o ponteiro, avançar num vetor de `uint16_t` e ver o salto de 2 bytes |
| 37.5 | Onde cada variável mora: flash, RAM, pilha e heap | Seções `.text`, `.rodata`, `.data` e `.bss`, cópia de `.data` no boot, pilha de chamadas, heap, mapa de memória, arquivo `.map` | Mapa de memória ao vivo: declarar variáveis e ver onde cada uma vai parar; pilha crescendo até colidir com o heap |
| 37.6 | `volatile`, `const` e `static` | O que o otimizador faz, por que um registrador precisa de `volatile`, variável compartilhada com interrupção, `const` em flash, `static` na função e no arquivo | Laço que espera uma flag, com e sem `volatile`, com o assembly gerado lado a lado |
| 37.7 | Structs, unions, alinhamento e endianness | Preenchimento e alinhamento, `sizeof`, union para ver bytes, little e big endian, struct que descreve os registradores de um periférico, campos de bits e por que evitá-los em protocolos | Struct com bytes de preenchimento coloridos; reordenar os campos e ver o tamanho cair; o mesmo `uint32_t` nos dois endians |
| 37.8 | Arrays, strings e buffer circular | Vetores sem verificação de limite, strings terminadas em zero, `snprintf`, buffer circular com índices de leitura e escrita, cheio e vazio, tamanho potência de dois | Buffer circular recebendo bytes da serial mais rápido do que o programa lê, até transbordar |
| 37.9 | Ponteiros para função, callbacks e máquinas de estado | Ponteiro para função, callback de driver, tabela de despacho, máquina de estados com `switch` e com tabela | A central do portão da aula 12.2 reescrita em C, com a tabela de transições e o estado atual destacado |
| 37.10 | Comportamento indefinido e avisos do compilador | Estouro com sinal, ponteiro inválido, variável não inicializada, ordem de avaliação; `-Wall -Wextra -Werror`; `-O0` contra `-O2`; noção de análise estática (o M53 aprofunda) | Programas que funcionam em `-O0` e quebram em `-O2`, com o aviso que os denunciaria |
| 37.11 | Oficina: parser de comandos pela serial | Receber linhas pela UART num buffer circular, separar comando e argumentos, tabela de comandos com ponteiros para função, respostas e testes no computador. Projeto de portfólio | Terminal serial simulado ligado ao parser; versões com defeito para consertar |

## M38 · Firmware em ARM Cortex-M (`m38-firmware-cortex-m`)

A placa das aulas é um microcontrolador Cortex-M4 genérico, com periféricos modelados no estilo dos mais comuns do mercado. O texto cita STM32, nRF52, RP2040 e afins pelo nome; a peça 3D não tem marca.

| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 38.1 | Por dentro de um Cortex-M | Núcleo, registradores do processador, barramentos, flash, RAM e periféricos, mapa de memória de 4 GB, famílias M0, M3, M4, M7 e M33 | Chip em corte com núcleo, barramentos e periféricos; placa de estudo genérica em 3D |
| 38.2 | Ler datasheet, manual de referência e errata | Os três documentos e o que há em cada um, tabela de pinos, registrador por registrador, valor de reset, errata, nota de aplicação | Caça ao registrador num manual fictício |
| 38.3 | Do reset ao `main`: vetores, startup e linker script | Tabela de vetores, ponteiro de pilha inicial, `Reset_Handler`, cópia de `.data` e zeragem de `.bss`, linker script, seções no `.map` | Reset em câmera lenta: o processador buscando a pilha e o vetor, a cópia da RAM e a chegada ao `main` |
| 38.4 | A árvore de clock | Oscilador interno e cristal, PLL, divisores dos barramentos, habilitar o clock do periférico | Árvore de clock com divisores ajustáveis e avisos de frequência fora do limite |
| 38.5 | GPIO por registradores | Modo, push-pull e open-drain, pull-up, velocidade, set e reset atômicos, função alternativa | Pino simulado com os registradores do GPIO: escrever os bits e ver tensão e corrente |
| 38.6 | Interrupções, NVIC e seções críticas | Exceções e interrupções, NVIC, prioridade e preempção, latência, ISR curta, variável compartilhada, condição de corrida | Linha do tempo das interrupções com prioridades, aninhamento e uma corrida num contador |
| 38.7 | Timers: base de tempo, PWM e captura | Prescaler e auto-reload, SysTick, PWM por hardware, captura de entrada, comparação | Timer com prescaler e período ajustáveis, a forma de onda e a conta da frequência |
| 38.8 | ADC e DMA sem travar o processador | Conversão única e contínua, tempo de amostragem, gatilho por timer, DMA circular, meio buffer e buffer cheio | Processador lendo o ADC comparado com o DMA fazendo o mesmo; uso de CPU nos dois casos |
| 38.9 | Baixo consumo e watchdog | Modos sleep, stop e standby, fontes de despertar, watchdog independente e de janela, causa do reset | Placa a bateria em cada modo; firmware que trava e o watchdog reiniciando |
| 38.10 | Oficina: controle de ventoinha sem biblioteca | Sensor no ADC, PWM na ventoinha, tacômetro por captura, botão por interrupção, tudo por registradores. Projeto de portfólio | Bancada com placa, ventoinha e osciloscópio; firmwares com defeito |

## M39 · Hardware para quem escreve firmware (`m39-hardware-para-firmware`)

| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 39.1 | Ler o esquema de uma placa com microcontrolador | Blocos (alimentação, reset, clock, boot, depuração, periféricos), nomes de rede, folhas, o que o firmware precisa tirar do esquema | Esquema ↔ placa 3D: achar cada bloco e o pino que o firmware usa |
| 39.2 | A alimentação do microcontrolador | LDO e conversor buck, desacoplamento, VDDA separado, brown-out, picos de corrente do rádio | Reset por queda de tensão quando o Wi-Fi transmite, com e sem capacitor |
| 39.3 | Clock, reset e pinos de boot | Cristal e capacitores de carga, circuito de reset, BOOT0, pinos de configuração do ESP32 | Placa que não inicia por causa de um pino de boot puxado errado |
| 39.4 | Entradas e saídas no mundo real | Proteção contra ESD, resistor série, tradutor de nível, acionar LED, MOSFET e relé, optoacoplador, corrente máxima por pino | Pino do microcontrolador queimando por carga demais, e a correção |
| 39.5 | Osciloscópio para firmware | Pino de depuração para medir o tempo de uma ISR, gatilho, sondas, terra da ponta de prova, ringing | Medir a latência de uma interrupção com o pino de depuração |
| 39.6 | Medir consumo: do miliampere ao microampere | Resistor shunt, amperímetro e faixa, medidor de perfil de energia, pico e média | Perfil de consumo de uma placa a bateria, com o vazamento escondido |
| 39.7 | Bring-up de uma placa nova | Inspeção, fonte com limite de corrente, tensões, clock, SWD, primeiro LED, periféricos um a um, registro | Placa nova passo a passo com lista de verificação |
| 39.8 | Ruído e problemas que parecem bug de firmware (A) | Terra compartilhado com motor, cabos longos, entrada flutuante, reset espúrio, EMI | Três "bugs" que são hardware, para descobrir |
| 39.9 | Oficina: bring-up da placa do sensor | Placa nova com defeitos de montagem e de projeto, do primeiro ligar ao firmware rodando. Projeto de portfólio | Bancada 3D com multímetro, osciloscópio e seis defeitos |

## M40 · Protocolos e drivers (`m40-protocolos-e-drivers`)

| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 40.1 | Como dois chips conversam | Serial e paralelo, síncrono e assíncrono, níveis de 3,3 V e 5 V, topologias, comparação dos protocolos | Escolher o protocolo certo para cinco situações |
| 40.2 | UART e RS-485 | Quadro, baud rate e erro de clock, paridade, overrun, RS-232 e RS-485, meio-duplex, controle de direção | Quadro da UART no analisador lógico com erro de baud |
| 40.3 | I2C a fundo | Start, stop, endereço, ACK e NACK, leitura de registrador, pull-up e capacitância, clock stretching, barramento travado | Transação I2C bit a bit; pull-up grande demais arredondando a borda |
| 40.4 | SPI a fundo | MOSI, MISO, SCK e CS, modos 0 a 3, velocidade, vários escravos, memória flash SPI, cartão SD | Modo errado lendo bits deslocados; flash com leitura, escrita e apagamento |
| 40.5 | CAN no firmware | Bit timing e ponto de amostragem, identificadores e filtros, caixas de envio, contadores de erro e bus-off, CAN FD | Dois nós com bit timing diferentes; nó defeituoso indo para bus-off |
| 40.6 | Como se escreve um driver | Da folha de dados à API, bloqueante, por interrupção e por DMA, estado e erros, tempo limite | Montar a API de um sensor de temperatura e umidade a partir da folha de dados |
| 40.7 | Depurar protocolos com analisador lógico | Taxa de amostragem, gatilho, decodificadores, o que olhar primeiro | Cinco capturas com defeito para diagnosticar |
| 40.8 | USB, 1-Wire e I2S (A) | Enumeração e classes USB (CDC, HID), 1-Wire, I2S para áudio | Enumeração USB passo a passo |
| 40.9 | Oficina: sensor e memória no mesmo projeto | Driver I2C do sensor, driver SPI da memória, registro de dados, falhas do barramento e recuperação. Projeto de portfólio | Bancada com analisador lógico e defeitos de hardware e de firmware |

## M41 · Arquitetura de firmware (`m41-arquitetura-de-firmware`)

| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 41.1 | Por que arquitetura importa | Código espaguete, acoplamento, custo de uma mudança, o que um revisor procura | Mesma mudança pedida em dois firmwares, contando os arquivos tocados |
| 41.2 | Camadas: HAL, BSP, drivers, serviços e aplicação | Quem pode chamar quem, fronteiras, onde fica cada código | Arrastar módulos de um firmware para a camada certa |
| 41.3 | Máquinas de estado hierárquicas | Estados aninhados, ações de entrada e de saída, guardas, statecharts | Statechart de uma máquina de café com estados aninhados |
| 41.4 | Firmware orientado a eventos | Fila de eventos, publicar e assinar, objetos ativos, quando cada estilo serve | Eventos circulando entre módulos, com a fila visível |
| 41.5 | Interfaces e inversão de dependência em C | Structs de ponteiros para função, tipos opacos, injeção de dependência | Trocar o sensor real por um simulado sem mexer na aplicação |
| 41.6 | Configuração, variantes e portabilidade | Mesma base para duas placas, arquivo de configuração, `#ifdef` controlado | O mesmo firmware levado a outra placa, com e sem camada de abstração |
| 41.7 | Erros, logs e diagnóstico em campo | Códigos de erro, `assert`, níveis de log, log em flash, registro de falhas após um reset | Dispositivo que falha em campo e o log que conta o que aconteceu |
| 41.8 | Documentar o firmware (A) | Diagramas de blocos e de sequência, registro de decisões, comentários de API, Doxygen | Ler um firmware documentado e um sem documentação |
| 41.9 | Oficina: refatorar um firmware espaguete | Levar um firmware de arquivo único a camadas, com testes que garantem o mesmo comportamento. Projeto de portfólio | Refatoração guiada com o antes e o depois |

## M42 · Sistemas operacionais de tempo real (`m42-rtos`)

Os exemplos usam a API do FreeRTOS, gratuita e a mais pedida nas vagas. O Zephyr tem módulo próprio (M49).

| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 42.1 | Superloop ou RTOS | Laço principal com flags, quando ele não dá conta, o que um RTOS oferece e o que custa | O mesmo firmware em superloop e em tarefas, com o tempo de resposta de cada um |
| 42.2 | Tarefas e escalonador | Tarefa, estados, prioridade, preempção, fatia de tempo, troca de contexto, tick | Escalonador ao vivo: criar tarefas, mudar prioridades e ver a linha do tempo |
| 42.3 | Tempo real de verdade | Prazo rígido e flexível, jitter, pior caso, utilização, taxa monotônica | Tarefas periódicas perdendo o prazo quando a utilização passa do limite |
| 42.4 | Filas | Produtor e consumidor, cópia e ponteiro, bloqueio com tempo limite, fila cheia | Sensor produzindo e gravação consumindo, com a fila enchendo |
| 42.5 | Semáforos, mutex e inversão de prioridade | Semáforo binário e contador, mutex, herança de prioridade, o caso da sonda em Marte | Inversão de prioridade acontecendo e resolvida com herança |
| 42.6 | Interrupções no RTOS | Funções seguras para ISR, adiar o trabalho para uma tarefa, notificações diretas | Interrupção que acorda a tarefa certa, com a latência medida |
| 42.7 | Memória e pilhas | Pilha por tarefa, marca d'água, estouro, alocação estática e dinâmica, fragmentação | Tarefas com pilha pequena demais e o gancho de estouro disparando |
| 42.8 | Deadlock, fome e condições de corrida (A) | Ordem de bloqueio, tempo limite, tarefa que nunca roda, corrida sem mutex | Três firmwares travados para descobrir a causa pela linha do tempo |
| 42.9 | Oficina: registrador de dados em FreeRTOS | Sensor, filtro, gravação, tela e comunicação em cinco tarefas, com pilha e prioridade dimensionadas. Projeto de portfólio | Cinco placas com defeito para diagnosticar pela linha do tempo |

## M43 · IoT profissional com ESP32 (`m43-iot-profissional`)

| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 43.1 | Arquitetura de um produto IoT | Dispositivo, gateway, nuvem e aplicativo; o que roda onde; custo por dispositivo; a internet caindo | Produto IoT em blocos, com falhas em cada elo |
| 43.2 | Wi-Fi no firmware | Eventos de conexão, reconexão com espera crescente, DHCP, provisionamento por BLE ou ponto de acesso | Dispositivo perdendo e recuperando o Wi-Fi, com a fila de mensagens guardada |
| 43.3 | Bluetooth Low Energy | Anúncio, conexão, GATT, serviços e características, notificações, pareamento, intervalo de conexão | Aplicativo simulado lendo as características de um sensor BLE |
| 43.4 | MQTT em produção | QoS 0, 1 e 2, sessão persistente, última vontade, retenção, projeto de tópicos, carga em JSON ou binária | Cem dispositivos, um broker e a rede falhando: o que chega e o que se perde |
| 43.5 | HTTP, CoAP e formatos de dados | REST, webhooks, CoAP sobre UDP, JSON, CBOR e Protocol Buffers | A mesma leitura em quatro formatos, com bytes e tempo de rádio |
| 43.6 | TLS, certificados e identidade do dispositivo | O que o TLS garante, cadeia de certificados, TLS mútuo, identidade por dispositivo, memória do handshake (o M51 aprofunda) | Handshake TLS passo a passo, com certificado vencido e servidor falso |
| 43.7 | Atualização remota (OTA) com rollback | Tabela de partições, duas imagens, verificação, marcar como válida, rollback, atualização em etapas | Atualização que falha no meio e a placa voltando para a versão anterior |
| 43.8 | Bateria, sono profundo e orçamento de energia | Corrente em cada estado, ciclo de trabalho, duração da bateria, memória que sobrevive ao sono | Planilha de energia do sensor: a bateria durando dias ou anos |
| 43.9 | Rede celular: NB-IoT, LTE-M e Cat-1 | Quando o Wi-Fi não chega, modem e comandos AT, PSM e eDRX, chip e plano, comparação com LoRaWAN (M49) | Consumo do modem em cada modo |
| 43.10 | Oficina: sensor a bateria que não perde dados | ESP32 com MQTT sobre TLS, OTA, sono profundo e recuperação de falhas. Projeto de portfólio | Projeto com rede, bateria e atualização falhando de propósito |

## M44 · Python para testes e automação (`m44-python-para-embarcados`)

| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 44.1 | Python para quem faz firmware | Onde aparece (scripts, testes, produção, análise), ambiente virtual, o mínimo da linguagem | Tarefas do dia a dia de firmware e o script que faz cada uma |
| 44.2 | Conversar com a placa pela serial | pyserial, protocolo de comandos, tempo limite, reconexão | Terminal simulado rodando o script contra o parser do 37.11 |
| 44.3 | Bytes, protocolos e dados | Módulo `struct`, endianness, CRC, decodificar um quadro, gráfico das leituras | Decodificar quadros binários de um sensor |
| 44.4 | Testes automatizados com pytest | Testes de sistema contra a placa, fixtures, parametrização, relatório | Bateria de testes com uma regressão pega |
| 44.5 | Hardware no laço | Fonte e multímetro controlados por SCPI, relé para simular botão, bancada automatizada | Bancada de teste automatizada com uma placa com defeito |
| 44.6 | Scripts no build | Gerar tabelas e código, número de versão, empacotar firmware, checar tamanho | Script que recusa um firmware grande demais |
| 44.7 | Ferramentas de produção (A) | Gravação em lote, número de série, teste de fábrica, registro | Linha de produção com gravação e teste |
| 44.8 | Oficina: bancada de teste automatizada | Testes do registrador de dados do 42.9 com fonte, relé e relatório. Projeto de portfólio | Bancada completa com defeitos sorteados |

## M45 · Prática profissional e carreira (`m45-carreira-em-embarcados`)

| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 45.1 | O mercado de embarcados | Cargos (firmware, hardware, IoT, Linux embarcado, validação), setores no Brasil (automotivo, agro, energia, médico, bens de consumo), o que as vagas pedem | Mapa de habilidades: o que cada cargo pede e em que aula do curso está |
| 45.2 | Depuração com SWD e JTAG | Sonda, GDB, breakpoints e watchpoints, ler registradores e memória, HardFault e a pilha da falha | Depurador simulado num firmware que dá HardFault |
| 45.3 | Testes unitários de firmware | Separar lógica de hardware, testar no computador, Unity, CppUTest e GoogleTest, dublês, TDD | Testes do parser do 37.11 falhando quando o código quebra |
| 45.4 | Git, revisão de código e CI para firmware | Commits e branches, pull request, revisão, CI que compila, testa e roda análise estática | Revisão de um pull request de firmware com quatro problemas |
| 45.5 | Do protótipo ao produto | EMC, homologação da Anatel, segurança elétrica, fabricação, gravação e número de série, custo | Linha do tempo de um produto, do protótipo à loja |
| 45.6 | Portfólio | Juntar os projetos da trilha, README, esquema, fotos e medições, o que recrutadores olham | Lista de verificação do portfólio |
| 45.7 | Entrevistas técnicas | Perguntas clássicas (`volatile`, ponteiros, interrupções, endianness, RTOS), exercícios, leitura de esquema, contar um projeto | Simulado de entrevista com correção |
| 45.8 | Oficina: projeto final integrador | Estação de monitoramento com sensores, RTOS, MQTT, OTA, testes e CI. Projeto de portfólio principal | Roteiro, lista de materiais e critérios de avaliação |

## M46 · Assembly ARM e arquitetura do processador (`m46-assembly-arm`)

| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 46.1 | Como um processador executa instruções | Busca, decodificação e execução, pipeline, registradores, contador de programa | Processador simulado executando instrução por instrução |
| 46.2 | O conjunto de instruções Thumb-2 | `mov`, `ldr` e `str`, aritmética, comparação, flags, desvios condicionais | Executar um trecho e ver registradores e flags |
| 46.3 | Ler o assembly que o compilador gera | Mapear C para assembly, `-O0` e `-O2`, Compiler Explorer, desmontar o `.elf` | C e assembly lado a lado, com a linha destacada nos dois |
| 46.4 | Chamadas de função e a pilha | Convenção AAPCS, r0 a r3, LR, `push` e `pop`, prólogo e epílogo, quadro da pilha | Pilha crescendo a cada chamada, com o endereço de retorno |
| 46.5 | Interrupções vistas pelo processador | Empilhamento automático, EXC_RETURN, tail-chaining e chegada tardia, pilhas MSP e PSP | Interrupção em câmera lenta no nível dos registradores |
| 46.6 | Memória, cache e barreiras (A) | Estados de espera da flash, aceleradores e cache, barreiras DMB, DSB e ISB, cache e DMA no M7 | DMA lendo dado velho por causa do cache |
| 46.7 | Contar ciclos e otimizar | Contador de ciclos DWT, inline, desenrolar laços, instruções DSP e SIMD, medir antes de otimizar | O mesmo filtro em quatro versões, com ciclos medidos |
| 46.8 | Assembly à mão (A) | Arquivo `.s`, assembly em linha, startup em assembly, quando vale a pena | Startup escrito em assembly, linha a linha |
| 46.9 | Oficina: otimizar um filtro digital | Medir, otimizar em C, usar SIMD e provar que o resultado é o mesmo. Projeto de portfólio | Bancada de ciclos com testes de equivalência |

## M47 · Linux embarcado (`m47-linux-embarcado`)

| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 47.1 | Microcontrolador ou Linux | Quando cada um serve, custo, consumo, tempo de boot, tempo real, placas comuns | Comparador de plataforma para cinco produtos |
| 47.2 | Do boot ao shell | ROM de boot, U-Boot, kernel, device tree, sistema de arquivos raiz, init | Boot em câmera lenta com o console serial; placa Linux genérica em 3D |
| 47.3 | Compilação cruzada e toolchain | Toolchain cruzada, sysroot, bibliotecas, `file` e `readelf` | Mesmo programa compilado para o computador e para ARM |
| 47.4 | Montar um sistema com Buildroot | Configuração, pacotes, imagem, tamanho | Configurador simulado e o tamanho da imagem mudando |
| 47.5 | Yocto: camadas, receitas e imagens (A) | Poky, camadas, receitas, `bbappend`, BSP | Camadas empilhadas e a receita que vence |
| 47.6 | Device tree | Nós, propriedades, `compatible`, overlays, como o kernel acha o hardware | Editar o device tree e ver o sensor aparecer ou sumir |
| 47.7 | GPIO, I2C e SPI pelo Linux | libgpiod, `/dev/i2c-*`, spidev, permissões | Ler o sensor I2C pelo terminal simulado |
| 47.8 | Escrever um driver do kernel (A) | Módulo do kernel, driver de plataforma, character device, `dmesg` | Carregar o módulo e ler a mensagem do kernel |
| 47.9 | Serviços, logs e atualização A/B | systemd, journal, partições A/B, atualização atômica, sistema somente leitura | Atualização A/B com falta de energia no meio |
| 47.10 | Oficina: gateway Linux para sensores | Placa Linux recebendo dados por RS-485 e BLE e publicando em MQTT. Projeto de portfólio | Projeto com falhas de boot e de driver |

## M48 · C++ moderno para embarcados (`m48-cpp-para-embarcados`)

| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 48.1 | C++ no microcontrolador | O que custa (exceções, RTTI, heap) e o que é de graça (classes, templates, `constexpr`) | Mesmo driver em C e em C++, com flash e RAM comparadas |
| 48.2 | Classes e RAII | Construtor e destrutor, RAII para interrupção e mutex, referências | Seção crítica com RAII: a trava que não dá para esquecer |
| 48.3 | Templates e `constexpr` | Templates de função e de classe, cálculo em tempo de compilação, tabelas geradas pelo compilador | Tabela de seno gerada na compilação, com custo zero ao rodar |
| 48.4 | Registradores com tipos | `enum class`, tipos fortes, acesso a registrador que recusa o valor errado | Erros de pino e de unidade pegos antes de gravar |
| 48.5 | Sem heap e sem exceções | Containers de tamanho fixo, `std::array`, erros com tipos de resultado, `-fno-exceptions` | Comparador de estratégias de erro |
| 48.6 | Polimorfismo estático | Funções virtuais e seu custo, CRTP, interfaces de driver para teste | Driver trocado por um dublê de teste sem custo |
| 48.7 | C++17 e C++20 na prática (A) | `std::span`, `std::optional`, `std::variant`, concepts, suporte dos compiladores para ARM | Trechos em C reescritos em C++ moderno |
| 48.8 | Oficina: driver do sensor em C++ | Reescrever o driver do 40.9 em C++ com testes, sem aumentar a flash. Projeto de portfólio | Projeto com medição de tamanho |

## M49 · Zephyr e LoRaWAN (`m49-zephyr-e-lorawan`)

| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 49.1 | O que é o Zephyr | O projeto, placas suportadas, `west`, estrutura de uma aplicação, comparação com FreeRTOS | Mapa de uma aplicação Zephyr |
| 49.2 | Kconfig e devicetree no Zephyr | Opções de configuração, overlays da placa, como o código acha o periférico | Mudar o pino de um LED só pelo devicetree |
| 49.3 | Threads, filas e tempo no Zephyr | Threads, `k_msgq`, `k_work`, timers, comparação com as primitivas do M42 | Linha do tempo das threads |
| 49.4 | Drivers e subsistemas | API de sensores, log, shell, armazenamento de configurações | Shell simulado consultando o sensor |
| 49.5 | LoRa por dentro | Modulação chirp, fator de espalhamento, banda, sensibilidade, orçamento de enlace | Tempo no ar e alcance para cada fator de espalhamento |
| 49.6 | LoRaWAN | Classes A, B e C, OTAA e ABP, chaves, ADR, gateway e servidor de rede, regras da faixa no Brasil | Entrar na rede e enviar uma mensagem, passo a passo |
| 49.7 | Anos de bateria com LoRaWAN | Tamanho da carga, mensagens confirmadas, downlinks, sono, orçamento de energia | Bateria durando meses ou anos conforme as escolhas |
| 49.8 | Bluetooth e rede no Zephyr (A) | Pilha BLE, rede IP, Thread e Matter como visão | Sensor BLE em Zephyr |
| 49.9 | Oficina: estação de campo LoRaWAN com Zephyr | Umidade do solo e chuva, LoRaWAN, sono profundo e atualização de configuração. Projeto de portfólio | Projeto com falhas de rede e de bateria |

## M50 · Redes industriais no firmware (`m50-redes-industriais-no-firmware`)

| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 50.1 | A fábrica vista pelo dispositivo | Onde o firmware entra (sensor, atuador, transmissor, gateway), determinismo, o que o cliente industrial espera | Pirâmide da automação com o dispositivo em cada nível |
| 50.2 | RS-485 robusto | Polarização, terminação, isolamento, aterramento, cabo e topologia | Barramento RS-485 com e sem terminação e polarização |
| 50.3 | Modbus RTU escravo | Mapa de registradores, funções 03, 06 e 16, CRC, tempo entre quadros, exceções | Mestre simulado lendo o dispositivo, com CRC errado e tempo estourado |
| 50.4 | Modbus mestre e Modbus TCP | Varredura, tempo limite, repetição, gateway RTU para TCP | Gateway com escravos que não respondem |
| 50.5 | CANopen e J1939 (A) | Dicionário de objetos, PDO e SDO, NMT, J1939 em máquinas agrícolas e caminhões | Nó CANopen entrando em operação |
| 50.6 | Ethernet industrial | Profinet, EtherNet/IP e EtherCAT, tempo real na Ethernet, chips e módulos dedicados | Ciclo do EtherCAT atravessando os nós |
| 50.7 | IO-Link e 4 a 20 mA com HART (A) | Sensor inteligente, parametrização remota, HART sobre o laço de corrente | Sensor IO-Link sendo configurado pelo mestre |
| 50.8 | Oficina: transmissor de temperatura Modbus | RS-485 isolado, Modbus RTU escravo, calibração e diagnóstico. Projeto de portfólio | Projeto com o CLP do M29 lendo o transmissor |

## M51 · Segurança de firmware (`m51-seguranca-de-firmware`)

A trilha ensina a defender os próprios dispositivos; os ataques aparecem só no nível necessário para entender a defesa.

| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 51.1 | Modelo de ameaças | Ativos, atacantes, superfícies (rede, rádio, porta de depuração, flash externa), casos reais | Modelo de ameaças de uma fechadura conectada |
| 51.2 | Criptografia para firmware | Hash, HMAC, AES, assinaturas com curvas elípticas, números aleatórios, aceleradores no chip | A mensagem com um bit trocado, com e sem assinatura |
| 51.3 | Boot seguro e cadeia de confiança | Raiz de confiança, assinatura verificada em cada etapa, chave pública gravada no chip | Imagem alterada sendo recusada no boot |
| 51.4 | Guardar chaves | Elemento seguro, TrustZone, eFuses, criptografia da flash, chave única por dispositivo | Onde guardar cada segredo e o que acontece se vazar |
| 51.5 | Travar a porta de depuração e a flash | Níveis de proteção de leitura, desabilitar SWD e JTAG, o que isso impede e o que não impede | Placa com e sem proteção diante de uma sonda |
| 51.6 | Atualização assinada e anti-rollback | Assinar a imagem, contador de versão, bloquear versões antigas | Firmware antigo sendo barrado |
| 51.7 | Falhas de memória | Estouro de buffer, strings de formatação, inteiros que estouram, proteções do compilador, MPU | Estouro de buffer num parser e a correção |
| 51.8 | Canais laterais e injeção de falha (A) | Consumo e tempo revelando segredos, comparação em tempo constante, glitch, contramedidas | Comparação de senha que vaza pelo tempo |
| 51.9 | Oficina: auditar a segurança de um dispositivo | Lista de verificação e oito problemas para achar e corrigir num dispositivo do curso. Projeto de portfólio | Auditoria guiada com relatório |

## M52 · Engenharia reversa de firmware (`m52-engenharia-reversa`)

Só em placas e firmwares do próprio aluno, do curso ou com autorização por escrito do dono. Os exemplos usam firmwares do próprio curso compilados sem símbolos.

| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 52.1 | Para que serve e onde fica o limite | Manutenção de equipamento sem fabricante, interoperabilidade, auditoria, o que a lei brasileira diz, ética e autorização | Casos para decidir: pode ou não pode |
| 52.2 | Reconhecer a placa | Identificar chips pela marcação, achar a folha de dados, seguir trilhas, desenhar o diagrama de blocos | Placa 3D sem documentação para mapear |
| 52.3 | Achar as portas de depuração | Pads de UART, SWD e JTAG, medir tensões e atividade, achar o baud rate | Achar a UART de uma placa com o multímetro e o analisador lógico |
| 52.4 | Ler a flash | Pela SWD quando liberada, flash SPI externa com clipe, formatos de imagem, achar o que há dentro | Imagem de flash com partições para identificar |
| 52.5 | Analisar o binário no Ghidra | Carregar no endereço certo, tabela de vetores, strings, periféricos pelo endereço, funções | Desmontagem guiada de um firmware do curso |
| 52.6 | Recuperar a lógica e os protocolos | Nomear funções, reconstruir structs, achar a máquina de estados, documentar o protocolo | Reconstruir o protocolo serial do parser do 37.11 sem o código |
| 52.7 | Comparar versões e achar mudanças (A) | Diferença entre binários, achar a correção de um bug, firmware modificado | Duas versões do mesmo firmware lado a lado |
| 52.8 | Oficina: documentar uma placa sem documentação | Placa do curso sem esquema nem código: do mapa de pinos ao protocolo documentado. Projeto de portfólio | Investigação guiada com relatório |

## M53 · Sistemas críticos (`m53-sistemas-criticos`)

| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 53.1 | Quando um erro de software machuca alguém | Casos históricos (radioterapia, aviação, carros), o que falhou e o que mudou | Linha do tempo de um acidente e onde cada barreira falhou |
| 53.2 | Normas de segurança funcional | IEC 61508, ISO 26262, IEC 62304 e DO-178C, níveis SIL e ASIL, o que a norma exige do firmware | Classificar o nível de risco de cinco funções |
| 53.3 | MISRA C na prática | Regras obrigatórias e recomendadas, desvios justificados, as regras que mais aparecem | Trecho com violações para achar e corrigir |
| 53.4 | Análise estática e cobertura | cppcheck e clang-tidy, cobertura de instruções, decisões e MC/DC | Testes com 100 % de linhas que deixam um caminho sem testar |
| 53.5 | Requisitos, rastreabilidade e o modelo em V | Requisitos testáveis, rastreabilidade do requisito ao teste, revisões | Matriz de rastreabilidade com lacunas |
| 53.6 | Redundância, watchdog e estado seguro | Estado seguro, testes de RAM e flash em operação, watchdog de janela, dois canais, votação | Falha de sensor com e sem o segundo canal |
| 53.7 | FMEA e árvore de falhas (A) | Modos de falha, severidade, ocorrência e detecção, árvore de falhas | FMEA de um aquecedor |
| 53.8 | Oficina: firmware de um aquecedor que não pode falhar | Requisitos, arquitetura com estado seguro, código MISRA, testes e cobertura. Projeto de portfólio | Projeto com falhas injetadas |

## Peças novas

A trilha é sobre software, então quase tudo é widget de aula em TypeScript, sem dispositivo novo no motor de circuitos. As peças reaproveitáveis ficam em `src/lessons/embarcados/` para que os módulos usem as mesmas:

| Peça | Usada em | O que faz |
|---|---|---|
| Visualizador de memória | M37, M38, M42, M46, M51 | Caixas de bytes com endereços, ponteiros como setas, seções e pilha |
| Registrador de bits | M37, M38, M48 | Registrador de 8, 16 ou 32 bits clicável, com máscara e operação |
| Microcontrolador Cortex-M genérico | M38 a M42, M45, M46 | Modelo em TypeScript de GPIO, NVIC, timer, ADC e DMA no nível dos registradores, ligado ao motor pelo contrato de firmware (`src/engine/firmware.ts`) |
| Analisador lógico | M39, M40, M50, M52 | Canais digitais, gatilho e decodificadores de UART, I2C, SPI e CAN |
| Linha do tempo de execução | M38, M42, M49, M53 | Interrupções e tarefas ao longo do tempo, com prioridades e prazos |
| Terminal simulado | M37, M44, M47, M49 | Console serial e shell com comandos roteirizados |

Peças 3D: placa de estudo Cortex-M genérica, sonda de depuração, analisador lógico, placa Linux genérica, módulo LoRa e elemento seguro. Nenhuma tem marca.

Os programas em C das aulas aparecem como código. Quando o aluno precisa ver o resultado, o widget executa um modelo determinístico em TypeScript que se comporta como o programa, e os números citados no texto são conferidos nos testes do módulo. O curso não compila C no navegador. Cada aula diz como repetir o exercício de graça no computador (GCC, Compiler Explorer, emuladores) e numa placa barata.

## Arquivos

- Módulos em `src/content/modulos/m37-c-para-embarcados.yaml` a `m53-sistemas-criticos.yaml`, publicados à medida que cada um fica pronto; até lá aparecem como "em breve" pelo `src/course/curriculum.ts`.
- Trilha em `src/content/trilhas/sistemas-embarcados.yaml` (`grupo: aprofundar`, `ordem: 24`).
- Aulas em `src/content/aulas/mNN-.../` e o que cada módulo usa em `src/lessons/mNN/`.

## Limites de segurança e de conteúdo

| Assunto | O curso ensina | O curso não ensina |
|---|---|---|
| Cargas da rede | Placas de 3,3 V e 5 V; cargas de 12 V com MOSFET; relé só com módulo pronto, como na aula 12.6 | Ligar 127 V ou 220 V na protoboard |
| Segurança de firmware | Proteger os próprios dispositivos, achar e corrigir falhas no código do curso | Invadir dispositivo de terceiros, contornar proteção de produto comercial |
| Engenharia reversa | Placas e firmwares próprios, do curso ou com autorização do dono | Extrair firmware protegido de produto comercial, pirataria, clonagem |
| Rádio | Potência e faixas permitidas no Brasil, equipamento homologado | Aumentar potência ou usar faixa não permitida |
| Sistemas críticos | Como as normas pensam e como o firmware é feito | O curso não certifica ninguém para projetar equipamento médico, automotivo ou aeronáutico |

Todas as aulas usam `seguranca: nenhum` ou `baixa-tensao`. Placas e ferramentas aparecem pelo nome comum (STM32, ESP32, nRF52, RP2040, FreeRTOS, Zephyr, GCC, Ghidra, Buildroot, Yocto); as peças 3D não têm marca.
