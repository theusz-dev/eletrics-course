# Inteligência artificial em microcontroladores (M32)

Plano de dezembro de 2026, no mesmo formato das trilhas de `06-especializacoes.md`. Os ids do módulo e das aulas estão em `src/course/curriculum.ts`.

A trilha soma 10 aulas num módulo próprio (M32). No fim, a pessoa entende o que um modelo pequeno faz dentro de um microcontrolador, treina e mede um modelo honestamente (treino e teste), prepara dados de acelerômetro, microfone e câmera, faz o modelo caber na memória e na bateria, detecta defeitos em motores aprendendo só o normal e monta uma luz que obedece à voz, sem internet.

Base que já existe, e que o M32 não repete: o microcontrolador, os pinos e o ADC (12.1), sensores (12.3), programação (12.5), relé inteligente e comando de cargas da rede (12.6), pull-up e I2C elétrico (11.3), conversão AD e Nyquist (11.6), som como sinal (23.1), somador com amplificador operacional (23.3), MOSFET com PWM (08.2), motor de indução (08.3) e os sensores do robô (26.4).

| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 32.1 | IA dentro do chip | Regra escrita contra regra aprendida, treinamento e inferência, por que no chip (tempo, energia, sem internet, privacidade), cadeia sensor-preparação-modelo-decisão, RAM, flash e MAC por ciclo | Cabe no microcontrolador: quatro placas, quatro tarefas; placa ESP32 em 3D |
| 32.2 | O neurônio artificial | Soma ponderada, peso e viés, degrau, sigmoide e ReLU, o neurônio como reta | Neurônio que separa quedas de outros movimentos; neurônio analógico com somador inversor e comparador no simulador |
| 32.3 | Como uma rede aprende | Entropia cruzada, gradiente descendente, taxa de aprendizado, épocas, camada oculta, treino e teste, sobreajuste | Rede treinada ao vivo no navegador, com regiões de decisão, curva de erro e acerto no teste |
| 32.4 | Do sensor ao dado | Acelerômetro MEMS, 1 g parado, I2C, taxa de amostragem, janela, falseamento, características | Janela do acelerômetro com amostragem e falseamento; módulo de 6 eixos em 3D com a massa de prova |
| 32.5 | Reconhecer gestos | Coleta de dados, classe "nada", classificador do centroide e softmax, matriz de confusão, mudanças depois do treino | Varinha de gestos com matriz de confusão, variação, amostragem e sensor girado |
| 32.6 | Reconhecer palavras | Microfone MEMS I2S ou eletreto com filtro, espectrograma mel de 49 × 40, classes, limiar e confirmação, privacidade | Filtro anti-falseamento no simulador; espectrogramas e limiar com ativações falsas por hora de TV; microfone MEMS em 3D |
| 32.7 | Reconhecer imagens (A) | Memória de uma foto, PSRAM, convolução, ReLU, agrupamento, classificar e detectar, iluminação e privacidade | Filtros passando por imagens de 12 × 12; placa Wi-Fi com câmera em 3D |
| 32.8 | Caber no chip e na bateria (A) | Quantização int8, flash e arena, sono profundo, corrente média e duração da bateria | Quantização de pesos, tamanho do modelo e bateria com e sem Wi-Fi |
| 32.9 | Detectar defeitos em motores (A) | Assinaturas de vibração (1×, 2×, folga, rolamento), detecção de anomalias, distância em desvios-padrão, velocidade variável | Espectro de vibração da bomba com quatro defeitos e o inversor; motor de indução em corte |
| 32.10 | Oficina: uma luz que obedece à voz (A) | Montagem com ESP32-S3, microfone I2S e fita de LED por MOSFET, dados, teste por pessoa, quantização, limiar, diagnóstico seguindo o caminho do dado | Oficina guiada e sete projetos com defeito |

Peças novas: dois circuitos de aula (neurônio analógico e filtro antes do conversor), sem dispositivos novos no motor, e três peças 3D: módulo acelerômetro e giroscópio, módulo de microfone MEMS I2S e placa Wi-Fi com câmera.

## Arquivos

- `src/content/modulos/m32-ia-em-microcontroladores.yaml` e `src/content/trilhas/ia-em-microcontroladores.yaml` (`grupo: aprofundar`, `ordem: 19`).
- Aulas em `src/content/aulas/m32-ia-em-microcontroladores/` e o que elas usam em `src/lessons/m32/`.
- Peças 3D novas em `src/three/parts/` (com o auxiliar `_sensor-module-kit.tsx`).

## Modelos que rodam no navegador

Os widgets usam modelos pequenos e determinísticos (gerador pseudoaleatório com semente), escritos em TypeScript, para que os números citados no texto sejam conferidos em `src/lessons/m32/m32.test.ts`: a rede de duas entradas treinada por gradiente descendente (32.3), o classificador de gestos pelo centroide mais próximo com nove características (32.5), as distribuições de confiança do detector de palavra com janelas correlacionadas (32.6) e o detector de anomalias por desvios-padrão em oito faixas do espectro (32.9). Valores de placas, consumo e tamanho de modelos aparecem como típicos.

## Limites de segurança, legais e de privacidade

| Assunto | O curso ensina | O curso não ensina |
|---|---|---|
| Cargas da rede | Fita de LED de 12 V com MOSFET; para lâmpadas, módulo pronto e certificado ligado como na aula 12.6 | Ligar carga de 127 V ou 220 V na protoboard |
| Microfone e câmera | Processar no chip, não guardar áudio nem fotos sem necessidade, avisar as pessoas, LGPD em linguagem simples | Gravar pessoas sem saber, apontar câmera para o vizinho |
| IA e proteções | O modelo ajuda, nunca substitui fotocélula, relé térmico, disjuntor ou botão de emergência | Usar IA no lugar de uma proteção |
| Sensores em motores | Instalar com o motor desligado e bloqueado, sensor a bateria | Abrir a caixa de ligação para alimentar o sensor |

Todas as aulas usam `seguranca: nenhum` ou `baixa-tensao`. Placas aparecem pelo nome comum (ESP32, ESP32-S3, ARM Cortex-M4) e ferramentas gratuitas podem ser citadas; as peças 3D não têm marca.
