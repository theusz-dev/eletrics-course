# Especializações: as sete trilhas novas (Parte 5)

Plano de dezembro de 2026. Os ids dos módulos e das aulas estão em `src/course/curriculum.ts`.

As sete trilhas somam 64 aulas novas em 7 módulos (M18 a M24). O curso passa de 114 para 178 aulas. Cada trilha tem um módulo próprio, aproveita aulas que já existem como base e termina numa oficina prática.


| Ordem | Trilha | Módulo | Aulas novas | O que a pessoa consegue fazer no fim |
|---|---|---|---|---|
| 1 | Conserto de eletrodomésticos | M18 | 10 | Achar o defeito de um aparelho e decidir se conserta ou encaminha |
| 2 | Comandos elétricos e automação industrial | M19 | 10 | Montar partidas de motor e programar um CLP em Ladder |
| 3 | Energia solar e baterias | M20 | 9 | Dimensionar um sistema e conferir uma proposta de instalação |
| 4 | Casa inteligente e segurança | M21 | 9 | Montar uma automação que funciona sem depender da nuvem |
| 5 | Elétrica automotiva | M22 | 9 | Diagnosticar partida, carga e consumo parasita com multímetro e scanner |
| 6 | Áudio e eletrônica analógica | M23 | 9 | Projetar um amplificador simples e ouvir o resultado no simulador |
| 7 | Projeto de placas | M24 | 8 | Levar um circuito do esquema à placa montada e testada |

Eletrodomésticos vem primeiro porque é a trilha mais próxima do objetivo do curso e a que mais reaproveita o módulo de diagnóstico. Projeto de placas fecha a lista porque pode usar circuitos das outras trilhas como exemplo.

## 1. Conserto de eletrodomésticos (M18)

Base que já existe: segurança (00.2), multímetro (03.1 a 03.4), capacitores (04.3), motor com capacitor (08.4), fontes (10.1 e 10.2), diagnóstico (M15) e ventilador de teto (17.1).


| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 18.1 | Antes de abrir o aparelho | Descarregar capacitores, medir fuga para a carcaça, lâmpada em série, quando não consertar | Lâmpada em série protegendo um aparelho em curto |
| 18.2 | Ferro, sanduicheira e cafeteira | Resistência, termostato e fusível térmico | Termostato ciclando; ferro em corte |
| 18.3 | Ventilador de mesa | Capacitor fraco, bucha presa, chave de velocidades, fusível térmico no enrolamento | Motor com defeito para medir; ventilador explodido |
| 18.4 | Liquidificador e furadeira | Motor universal, escovas, comutador, controle de velocidade | Motor universal com carga e escova gasta |
| 18.5 | Geladeira e ar-condicionado | Compressor, relé de partida, protetor, termostato, capacitor duplo, noção de inverter | Partida do compressor com e sem relé; geladeira em corte |
| 18.6 | Máquina de lavar por dentro | Eletroválvula, pressostato, trava da tampa, bomba, motor e placa | Ciclo de lavagem completo ligado à cena 3D |
| 18.7 | Máquina de lavar com defeito | Não enche, não centrifuga, não drena, desarma o DR | Quatro defeitos para descobrir medindo |
| 18.8 | Micro-ondas | Como gera calor, intertravamento da porta, testes externos e o que não abrir | Sequência das chaves da porta; micro-ondas em corte |
| 18.9 | Fontes chaveadas e TV LED | Fusível, ponte, capacitor, chaveador, standby e backlight | Fonte com defeito para diagnosticar em baixa tensão |
| 18.10 | Oficina: três aparelhos na bancada | Do sintoma ao teste final, com decisão de custo | Bancada 3D com defeitos sorteados |

Peças novas: termostato, fusível térmico, motor universal, compressor com relé de partida, eletroválvula, pressostato e quatro aparelhos em 3D.

## 2. Comandos elétricos e automação industrial (M19)

Base que já existe: relés e contatores (05.6), trifásico (06.7), proteção (07.3), motor trifásico (08.3), portas lógicas (11.2) e máquinas de estado (12.2).


| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 19.1 | Os componentes do painel | Contator, relé térmico, disjuntor-motor, botoeiras, sinaleiros, bornes | Contator explodido, com contatos acionados pela bobina |
| 19.2 | Partida direta | Diagrama de força e de comando, selo, proteção | Força e comando lado a lado, com sobrecarga desarmando o térmico |
| 19.3 | Reversão de sentido | Troca de duas fases e intertravamento elétrico e mecânico | O curto entre fases quando falta o intertravamento |
| 19.4 | Partida estrela-triângulo | Corrente e torque de partida, temporização, quando não serve | Gráfico de corrente comparado com a partida direta |
| 19.5 | Soft-starter e inversor de frequência | Rampa, relação V/f, parâmetros básicos, frenagem | Variar a frequência e ver rotação e torque |
| 19.6 | Sensores e o comando em 24 V | Indutivo, capacitivo, óptico, boia, PNP e NPN | Ligar o sensor certo na entrada certa |
| 19.7 | Segurança de máquinas | Parada de emergência, relé de segurança, bloqueio e etiquetagem, NR-10 e NR-12 | Falha de um canal e a reação do relé de segurança |
| 19.8 | O CLP por dentro | Entradas, saídas, ciclo de varredura, linguagens da IEC 61131-3 | Ciclo de varredura em câmera lenta; CLP genérico em 3D |
| 19.9 | Programar em Ladder | Contatos, bobinas, selo, temporizadores e contadores | Editor Ladder que comanda o circuito simulado |
| 19.10 | Oficina: caixa d’água e esteira | Painel completo, do diagrama ao teste | Painel 3D para ligar e programar, com defeitos |

Peças novas: contator de três polos, relé térmico, relé temporizador, inversor, sensores industriais, CLP e o editor Ladder. O editor é a peça mais trabalhosa das sete trilhas.

## 3. Energia solar e baterias (M20)

Base que já existe: potência e energia (01.5), série e paralelo (02.2 e 02.3), fontes chaveadas (10.2), baterias (10.3), energia solar (10.4) e backup (17.6).


| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 20.1 | Quanto você consome e quanto o sol entrega | Leitura da conta, horas de sol pleno, orientação e inclinação | Telhado 3D com o sol ao longo do dia e do ano |
| 20.2 | Painéis em série e em paralelo | Strings, temperatura, sombra e diodo de bypass | Montar a string e ver a curva mudar com a sombra |
| 20.3 | MPPT e inversor | Do painel à senoide da rede, eficiência, faixa de tensão | Conversor MPPT procurando o ponto de máxima potência |
| 20.4 | Sistema ligado à rede | Medição bidirecional, compensação, Fio B, anti-ilhamento | Um dia de geração e consumo; queda da rede desligando o inversor |
| 20.5 | Sistema isolado e híbrido | Autonomia, controlador de carga, cargas prioritárias | Uma semana com dias nublados |
| 20.6 | Bancos de lítio e BMS | LiFePO4 e chumbo-ácido, balanceamento, proteções, ciclos | Células desequilibradas com e sem BMS; bateria em corte |
| 20.7 | Proteção do lado CC | Arco elétrico, string box, DPS, aterramento, desligamento rápido | Arco em CC comparado com CA ao abrir o circuito |
| 20.8 | Carregador de carro elétrico | Modos de recarga, circuito exclusivo, DR adequado, demanda da casa | Carro, chuveiro e forno disputando o padrão de entrada |
| 20.9 | Oficina: dimensionar uma casa | Do consumo à lista de materiais e à análise da proposta | Planejador completo com a casa em 3D |

Peças novas: painel como dispositivo do motor de simulação, controlador MPPT, inversor, célula de lítio com BMS, string box e estação de recarga.

## 4. Casa inteligente e segurança (M21)

Base que já existe: sensores magnéticos (05.5), microcontroladores (M12), sem fio (M13), fechadura e porteiro (17.4) e lâmpada com ESP32 (17.7).


| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 21.1 | Como a casa conversa | Wi-Fi, Zigbee, Thread e Matter; controle local e nuvem | Casa 3D com a internet caindo: o que continua funcionando |
| 21.2 | MQTT | Broker, tópicos, retenção, confirmação de entrega | Mensagens passando entre sensor, broker e lâmpada |
| 21.3 | Home Assistant e ESPHome | Instalação, dispositivos, painéis e automações | Editor de regras: quando, se, então |
| 21.4 | Interruptores e relés inteligentes | Com e sem neutro, paralelo, cargas indutivas, espaço na caixa | Ligação na caixa 4×2 com as consequências do erro |
| 21.5 | Medir o consumo da casa | Transformador de corrente, medidor no quadro, alertas | Quadro com medidor e gráfico por circuito |
| 21.6 | Câmeras | IP, PoE, gravador, posição, armazenamento, privacidade e senhas | Campo de visão das câmeras no terreno 3D |
| 21.7 | Alarme e cerca elétrica | Zonas NA, NF e com resistor de fim de linha; energizador, aterramento e lei | Cortar ou curtar o fio de cada tipo de zona |
| 21.8 | Interfone e controle de acesso | Dois fios e IP, tags, fechadura eletroímã, saída de emergência | Falta de energia com cada tipo de fechadura |
| 21.9 | Oficina: a casa completa | Projeto, rede, bateria de reserva e teste sem internet | Casa 3D para configurar e testar |

Peças novas: energizador de cerca, zona de alarme, transformador de corrente, câmera, central de alarme e um broker MQTT simulado no navegador. Nenhuma aula exige servidor nosso.

## 5. Elétrica automotiva (M22)

Base que já existe: bateria na partida (02.7), fusíveis (04.6), relés (04.7), indução (05.3), motor CC (08.1) e sistema elétrico do carro (17.5).


| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 22.1 | Ler o esquema elétrico do carro | Linhas 30, 15 e 31, cores, conectores, pontos de massa, segurança com airbag | Seguir um circuito do esquema até o carro em 3D |
| 22.2 | Bateria e partida | CCA, teste de carga, motor de partida, queda de tensão nos cabos | Partida com bateria fraca e com cabo oxidado |
| 22.3 | Alternador | Trifásico retificado, regulador, ondulação, alternador inteligente | Diodo queimado visto no osciloscópio; alternador explodido |
| 22.4 | Iluminação e acessórios | Relé, fusível, bitola, LED no lugar de halógena | Instalar um farol auxiliar e testar a proteção |
| 22.5 | Sensores do motor | Temperatura, rotação, posição, pressão e sonda lambda | Sinal de cada sensor bom e com defeito |
| 22.6 | Ignição e injeção | Bobina, vela, bicos, largura de pulso | Bobina gerando alta tensão; tempo de injeção |
| 22.7 | Rede CAN | Par diferencial, terminação de 120 Ω, quadros e prioridade | Barramento com curto, fio aberto e terminação errada |
| 22.8 | Scanner OBD-II | Conector, códigos, dados ao vivo, código não é diagnóstico | Scanner virtual num carro com defeito |
| 22.9 | Oficina: o carro que amanhece sem bateria | Consumo parasita, teste de queda de tensão, relatório | Carro 3D com três causas possíveis |

Peças novas: alternador com regulador, motor de partida, bobina de ignição, sensores automotivos, barramento CAN e scanner. Alta tensão de híbridos e elétricos aparece só como reconhecimento de risco.

## 6. Áudio e eletrônica analógica (M23)

Base que já existe: osciloscópio (03.5), RC (04.4), impedância e filtros (06.4 e 06.6), transistor amplificador (09.7), MOSFET (09.8) e fonte linear (10.1).


| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 23.1 | Som como sinal elétrico | Frequência, amplitude, decibel, níveis de microfone e de linha | Ouvir e ver ondas; escala de dB |
| 23.2 | Amplificador operacional | Malha aberta, realimentação, comparador, curto virtual | Comparador que vira amplificador ao fechar a malha |
| 23.3 | Ganho na prática | Inversor, não inversor, somador, saturação, banda | Mesa de som simples com três entradas |
| 23.4 | Filtros ativos e equalizador | Passa-baixa, passa-alta, graves e agudos | Diagrama de Bode com o som filtrado |
| 23.5 | Osciladores | Onda quadrada, ponte de Wien, nota musical | Gerar um tom e afinar com um potenciômetro |
| 23.6 | Pré-amplificador e ruído | Microfone de eletreto, laço de terra, blindagem, desacoplamento | Encontrar a causa do zumbido de 60 Hz |
| 23.7 | Amplificador de potência | Classes A, B, AB e D, distorção de cruzamento, dissipação | Ouvir a distorção e ver a temperatura subir |
| 23.8 | Alto-falantes e caixas | Impedância, potência, associação, divisor, volume da caixa | Cone em corte vibrando com o sinal |
| 23.9 | Oficina: amplificador para o celular | Fonte, pré, potência, montagem e medição | Placa 3D para montar, medir e ouvir |

Peças novas: alto-falante, microfone de eletreto, amplificador integrado genérico e a saída de som da simulação. O primeiro passo da trilha é testar se o motor calcula o áudio rápido o bastante; se não calcular, o trecho é processado antes de tocar.

## 7. Projeto de placas (M24)

Base que já existe: protoboard (03.6), componentes (M04 e M09), microcontroladores (M12) e placas (M14).


| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 24.1 | Da protoboard ao projeto | Requisitos, diagrama de blocos, escolha de componentes, folha de dados | Circuito da oficina funcionando no simulador |
| 24.2 | Esquema no KiCad | Símbolos, redes, alimentação, verificação elétrica | Achar os erros de um esquema |
| 24.3 | Encapsulamentos e footprints | PTH e SMD, medidas, conferência em papel 1:1 | Encaixar o componente 3D no footprint certo |
| 24.4 | Posicionamento e trilhas | Largura por corrente, plano de terra, desacoplamento, separação da rede | Minieditor de trilhas com aquecimento visível |
| 24.5 | Conferir e fabricar | Regras de projeto, Gerber, furação, opções do fabricante | Camadas do Gerber virando placa em 3D |
| 24.6 | Solda SMD | Ferro, pasta, estêncil, ar quente, defeitos | Solda SMD em 3D, com curva de temperatura |
| 24.7 | Primeira energização | Inspeção, limite de corrente, medição por etapas | Placa nova com um curto para localizar |
| 24.8 | Oficina: módulo de relé com ESP32 | Do esquema ao teste final, com arquivos para baixar | Projeto completo em 3D e no KiCad |

Peças novas: minieditor de trilhas, visualizador de camadas, componentes SMD e os arquivos KiCad da oficina.

## Arquivos de cada trilha

Cada frente cria só arquivos novos, para não disputar os comuns:

- `src/content/modulos/mNN-<slug>.yaml` com `parte: 5` e o id que está em `src/course/curriculum.ts`.
- `src/content/trilhas/<slug>.yaml` com `grupo: aprofundar` e `ordem` de 5 (eletrodomésticos) a 11 (placas), na ordem da tabela acima. Os itens começam pelas aulas de base e terminam no módulo.
- As aulas publicadas aparecem no lugar das planejadas; as demais continuam como "em breve", sem editar nada.
- Para mudar o slug ou o título de uma aula planejada, edite só o bloco do próprio módulo em `src/course/curriculum.ts`.

## Como entra no site e como será produzido

Os sete módulos formam a Parte 5 · Especializações. A página de trilhas passa a ter dois grupos: as quatro atuais como ponto de partida e as sete novas para aprofundar. A trilha Curso completo continua com M00 a M17, para não crescer sem aviso para quem já começou.

Cada trilha é produzida nesta ordem:

Peças novas do simulador e do 3D, com testes.

Duas aulas-piloto publicadas, para você avaliar o nível de realismo.

As demais aulas e a oficina final.

Revisão técnica e de segurança antes de a trilha aparecer como completa.

Os PRs 48, 49 e 50 devem entrar antes das cenas 3D novas, porque mudam os mesmos arquivos de base. Peças do simulador e textos podem começar antes.

## Limites de segurança


| Assunto | O curso ensina | O curso não ensina |
|---|---|---|
| Micro-ondas | Funcionamento, chaves da porta, testes externos com o aparelho fora da tomada | Abrir ou medir o circuito de alta tensão |
| Geladeira e ar-condicionado | Parte elétrica | Mexer no gás refrigerante |
| Solar ligado à rede e recarga de carro | Entender, dimensionar e conferir a proposta | Executar sem profissional habilitado |
| Cerca elétrica | Funcionamento, exigências da lei e inspeção visual | Modificar o energizador |
| Airbag e alta tensão de elétricos | Reconhecer e manter distância | Desmontar ou medir |
| Painéis industriais | Montagem em bancada e simulação | Trabalhar em painel energizado |

## Normas e versões que afetam as aulas

Três itens mudam em breve ou todo ano, então as aulas que os citam levam a data da última conferência. Os dados da tabela vêm das páginas ligadas em cada linha, em parte artigos do setor; o texto das normas da ABNT é pago e não foi consultado.


| Tema | Situação encontrada | Aulas |
|---|---|---|
| NR-10 | Nova redação publicada em 1º de junho de 2026, em vigor um ano depois | 19.7 e avisos de segurança |
| NBR 5410 | Edição de 2004 em revisão; não encontrei a publicação da nova edição | 20.8, 21.4 e o M07 atual |
| Fio B da Lei 14.300 | 60% em 2026 para sistemas homologados após 7 de janeiro de 2023; o percentual sobe por ano | 20.4 |
| NBR 17193 | Exige proteção contra arco e desligamento rápido em sistemas solares em edificações | 20.7 |
| NBR 17019 | Circuito exclusivo e DR individual de até 30 mA por ponto de recarga em CA | 20.8 |
| Lei 13.477/2017 | Choque pulsado, placas nos dois lados e altura mínima em área urbana, sem fixar número | 21.7 |
| IEC 61131-3 | A edição de 2025 mantém Ladder e retira a lista de instruções | 19.8 e 19.9 |
| KiCad | Versão 10.0.6, de agosto de 2026, é a mais recente que encontrei | M24 |
