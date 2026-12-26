# Telas e displays (M34)

Plano de dezembro de 2026, no mesmo formato das trilhas de `06-especializacoes.md`. Os ids do módulo e das aulas estão em `src/course/curriculum.ts`.

A trilha soma 10 aulas num módulo próprio (M34). No fim, a pessoa entende como se forma a imagem em cada tipo de tela, vista pixel a pixel (LED, LCD, OLED e papel eletrônico), como a tela sente o toque e como a imagem chega do processador ao painel, e monta um placar com display de LED multiplexado e LCD de caracteres.

Base que já existe, e que o M34 não repete: LEDs (09.4), transistor como chave (09.6), MOSFET (09.8), capacitores e circuito RC (04.3 e 04.4), divisor de tensão (02.6), conversão AD e PWM (11.6), microcontrolador (12.5), a TV LED e a fonte dela (18.9) e o conserto de tela, toque e cabos flat de celular (27.7). As aulas do M34 explicam como as telas funcionam por dentro e mandam para 18.9 e 27.7 quando o assunto é conserto.

| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 34.1 | Do pixel à imagem | Pixel, subpixel, mistura aditiva, resolução, densidade, distância em que os pixels somem, taxa de atualização, telas que emitem, filtram e refletem | Lupa de pixel com mistura de cores e densidade de telas reais |
| 34.2 | LEDs, sete segmentos e multiplexação | Segmentos, cátodo e ânodo comum, resistor por segmento, multiplexação, corrente média e de pico, fantasma, matrizes e painéis de LED | Varredura com dígitos, frequência e corrente; display de 7 segmentos em 3D |
| 34.3 | Cristal líquido: a persiana de luz | Polarização, polarizadores, cristal nemático torcido, limiar e tons de cinza, tensão alternada obrigatória, LCD de segmentos, temperatura | Célula TN com tensão, polarizadores e CA/CC; pixel de LCD ampliado em 3D |
| 34.4 | A matriz ativa: um transistor por subpixel | Linhas e colunas, tempo de linha, limite da matriz passiva, TFT e capacitor de armazenamento, inversão de polaridade, drivers, TN, IPS e VA, pixel morto | Contraste da matriz passiva por número de linhas; subpixel com TFT no simulador; pixel de LCD explodido em 3D |
| 34.5 | Luz de fundo e escurecimento local | Camadas da luz de fundo, vazamento do preto, zonas, halo, mini-LED, pontos quânticos, PWM e corrente | Zonas de luz de fundo com contraste, halo e consumo |
| 34.6 | OLED: cada ponto é uma luz | Camadas do OLED, pixel 2T1C, variação do limiar e compensação, consumo por imagem, marca na tela, PWM, microLED | Pixel 2T1C no simulador; consumo OLED × LCD; envelhecimento; pixel de OLED explodido em 3D |
| 34.7 | Papel eletrônico | Microcápsulas, eletroforese, biestabilidade, tons por duração de pulso, fantasma, atualização completa, frio | Três cápsulas com atualização rápida e completa; papel eletrônico ampliado em 3D |
| 34.8 | Toque resistivo e capacitivo | Tela resistiva como divisor de tensão, conversor AD, calibração, capacitância própria e mútua, fantasmas, luvas, água e canetas, on-cell e in-cell | Leitura X da tela resistiva no simulador; grade capacitiva com um e dois dedos |
| 34.9 | Do processador à tela: sinais e taxas (A) | Framebuffer, sincronismo, taxa de dados, I²C, SPI, MIPI DSI, LVDS/eDP, HDMI, DisplayPort, T-Con, tempo de resposta, borrão, taxa variável | Calculadora de taxa com as ligações |
| 34.10 | Oficina: um placar com display | Display de 4 dígitos multiplexado com transistores, LCD de 16 × 2 com I²C, contraste, endereço, medidas e diagnóstico | Oficina guiada e sete placares com defeito |

Peças novas: três peças 3D ampliadas, sem escala de bancada (`ground: 'nenhum'`): `lcd-pixel` (pixel de LCD de matriz ativa com moléculas que respondem ao nível de cada subpixel), `oled-pixel` (pixel de OLED com as camadas orgânicas e a luz de cada cor) e `e-paper` (microcápsulas com partículas brancas e pretas sobre três pixels), com o auxiliar `_display-kit.tsx`. As simulações usam só dispositivos que já existem no motor (MOSFET, LED, capacitor, chave, potenciômetro, fontes).

## Arquivos

- `src/content/modulos/m34-telas-e-displays.yaml` e `src/content/trilhas/telas-e-displays.yaml` (`grupo: aprofundar`, `ordem: 21`).
- Aulas em `src/content/aulas/m34-telas-e-displays/` e o que elas usam em `src/lessons/m34/`.
- Peças 3D novas em `src/three/parts/`.

## Modelos e valores típicos

- A curva da célula TN é um degrau suave entre 1,5 V (10 %) e 2,25 V (90 %), típica de misturas para 5 V. O limite da matriz passiva é o resultado de Alt e Pleshko, $\sqrt{(\sqrt{N}+1)/(\sqrt{N}-1)}$.
- O escurecimento local usa uma imagem de 64 × 36 células, contraste nativo de 1.000:1 e 4 % de luz vazando de cada zona vizinha.
- O consumo OLED × LCD é de uma tela de 6,1" típica (0,25 W de circuitos, 1,2 W de luz de fundo, 2 W de OLED no branco, com o azul gastando mais). O envelhecimento usa meia-vida de 15.000 h para o azul no brilho máximo e expoente 1,7 para o brilho, ilustrativos.
- O papel eletrônico atravessa a cápsula em 0,3 s a 15 V e 25 °C, com partículas mais lentas perto das paredes e duas vezes mais lentas a cada 10 °C a menos.
- As capacidades das ligações são taxas úteis típicas (I²C rápido 0,4 Mbit/s, SPI de display 40 Mbit/s, MIPI DSI de 4 vias 6 Gbit/s, HDMI 1.4 8,16, HDMI 2.0 14,4, DisplayPort 1.4 25,92 e HDMI 2.1 42,67 Gbit/s), com 5 % a mais de intervalos na imagem.
- As simulações de subpixel usam valores ampliados (1 µF no pixel do LCD, miliampères no OLED) e dizem isso no texto.

## Limites de segurança

Todas as aulas usam `seguranca: nenhum` ou `baixa-tensao`. Quando o assunto encosta em aparelhos ligados à rede (TV, painel de LED com fonte), a aula diz que a fonte tem um lado ligado à rede e capacitores com carga, e manda para as aulas de conserto (18.9 e 27.7) em vez de ensinar a abrir o aparelho. A oficina é toda em 5 V pelo USB. Marcas e números de modelo de fabricantes não aparecem nas peças 3D nem nas aulas; os chips são descritos pela função (controlador de LCD de caracteres, expansor I²C de 8 saídas).
