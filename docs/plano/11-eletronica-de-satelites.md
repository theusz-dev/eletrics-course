# Eletrônica de satélites (M31)

Plano de dezembro de 2026, no mesmo formato das trilhas de `06-especializacoes.md`. Os ids do módulo e das aulas estão em `src/course/curriculum.ts`. (O número 10 deste plano fica para a trilha de redes, M30.)

A trilha soma 10 aulas num módulo próprio (M31). No fim, a pessoa entende como um satélite pequeno vive de sol e bateria, como a energia é distribuída a bordo sem que um defeito derrube o resto, como o satélite conversa com a Terra, por que a frequência muda numa passagem, como apontar uma parabólica, como o GPS calcula a posição e como a eletrônica sobrevive à radiação, e monta uma estação que recebe imagens de satélites meteorológicos.

Base que já existe, e que o M31 não repete: energia solar e irradiância (10.4, 20.1), bancos de lítio e BMS (20.6, 25.1), MPPT (20.3), diodo e Schottky (09.2), fontes chaveadas (10.2), flip-flops e memória (11.4), sensores e microcontrolador (12.x), antenas (13.2), propagação, dBm e enlace terrestre (28.8), modulação digital (28.9), antenas de TV e cabo coaxial (28.7).

| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 31.1 | O satélite por dentro | Órbita como queda, período, LEO, MEO e GEO, subsistemas, atitude, CubeSat, chaves de separação, o ambiente espacial | Órbitas: período, velocidade, eclipse, passagem e atraso; CubeSat 3U em 3D |
| 31.2 | Painéis solares no espaço | Constante solar, tripla junção, ângulo do sol, média de um corpo girando, perdas e envelhecimento | Balanço de energia por configuração, célula, atitude e altitude |
| 31.3 | A bateria e o eclipse | Energia por eclipse, profundidade de descarga, ciclos por ano, vida útil, aquecedor | Seis órbitas de carga e descarga com vida estimada |
| 31.4 | Distribuição de energia a bordo | EPS, diodo de bloqueio, DET e MPPT, regulador shunt, chaves com limite de corrente, pino RBF | Barramento real no motor: painel de tripla junção, Schottky, bateria 2S, curto do painel e diodo em curto |
| 31.5 | Comunicação com a Terra | Distância oblíqua, temperatura de ruído, Eb/N0, taxa de dados, faixas UHF, S e X, estação terrena, licença | Conta do enlace de descida, linha por linha |
| 31.6 | Passagens e efeito Doppler (A) | Nascer e pôr, previsão por elementos orbitais, órbita heliossíncrona, Doppler e correção | Passagem com elevação, distância e Doppler no tempo |
| 31.7 | TV por satélite e a antena parabólica | Transponder, apontamento, declinação magnética, LNB e frequência no cabo, bandas C e Ku, chuva, migração por causa do 5G | Azimute e elevação por cidade e posição do satélite; parabólica offset em 3D |
| 31.8 | GPS: a posição pelos satélites | Tempo de voo, pseudodistância, quatro satélites, espalhamento espectral, relatividade, módulo NMEA | Trilateração com erro de relógio num corte plano |
| 31.9 | Radiação: proteger a eletrônica | Cinturões, Anomalia do Atlântico Sul, dose total, inversão de bit, latch-up, EDAC, TMR, varredura, watchdog, limitador | Um dia de memória em órbita, com proteção e varredura |
| 31.10 | Oficina: receber imagens de um satélite meteorológico | Dipolo em V, receptor SDR, previsão, gravação, valores de referência, diagnóstico | Oficina guiada e sete estações com defeito; dipolo em V em 3D |

Peças novas: o circuito `m31/barramento-do-satelite` (usa o `solar-panel` com tensão e corrente de quatro células de tripla junção) e três peças 3D: CubeSat 3U, parabólica offset de banda Ku e dipolo em V de 137 MHz.

## Arquivos

- `src/content/modulos/m31-eletronica-de-satelites.yaml` e `src/content/trilhas/eletronica-de-satelites.yaml` (`grupo: aprofundar`, `ordem: 18`).
- Aulas em `src/content/aulas/m31-eletronica-de-satelites/` e o que elas usam em `src/lessons/m31/`.
- Peças 3D novas em `src/three/parts/`.

## Modelos simplificados

- Órbitas circulares numa Terra esférica, sem o giro da Terra nas passagens; o eclipse é o maior do ano (sol no plano da órbita).
- Potência solar com células típicas de 26,6 cm², 29,5 % (tripla junção) ou 15 % (silício) e 15 % de perdas; um corpo girando vê um quarto da área.
- Vida da bateria pela regra típica N ≈ 1.000/DoD².
- Enlace com 500 K de temperatura de sistema, 3 dB de perdas extras e Eb/N0 de 10 dB exigido.
- A memória sob radiação usa taxas cerca de mil vezes maiores que as reais, para mostrar num dia o que leva anos; a aula diz isso.

## Limites de segurança e legais

| Assunto | O curso ensina | O curso não ensina |
|---|---|---|
| Transmitir para satélites | Que exige licença de radioamador da Anatel, mesmo nas faixas de radioamador | Transmitir sem licença, interferir em satélites |
| Antena no telhado | Distância da rede elétrica, trabalho em altura com outra pessoa e equipamento (NR-35), desligar em tempestade | Subir em torre ou poste, mexer perto da rede da distribuidora |
| Bateria de lítio na bancada | Fusível, BMS, carregador de lítio, pino RBF | Carregar lítio sem proteção |

Todas as aulas usam `seguranca: nenhum` ou `baixa-tensao`. Valores de peças e de sinais aparecem como típicos, sem marca nem modelo de fabricante.
