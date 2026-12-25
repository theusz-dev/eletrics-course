# Robótica (M26)

Plano de dezembro de 2026, no mesmo formato das trilhas de `06-especializacoes.md`. Os ids do módulo e das aulas estão em `src/course/curriculum.ts`.

A trilha soma 9 aulas novas num módulo próprio (M26). No fim, a pessoa consegue montar um robô de duas rodas, escolher motor, driver e bateria, ligar e calibrar os sensores, ajustar o controle PID e achar o defeito quando o robô sai da pista.

Base que já existe: motor CC (08.1), ponte H e PWM (08.2), passo, servo e brushless (08.5), redutores (08.6), máquinas de estado (12.2), sensores (12.3), atuadores (12.4), programação (12.5), conversão A/D e PWM (11.6) e baterias (10.3).

| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 26.1 | O robô por dentro | Sentir, decidir e agir; chassi, sensores, microcontrolador, driver, motores e bateria; o tempo do laço | Robô de duas rodas explodido; o laço em câmera lenta |
| 26.2 | Motores, rodas e driver | Torque para subir rampa, velocidade na roda, corrente de partida, driver bipolar contra MOSFET, freio e roda livre | Driver com queda de tensão e motor travado aquecendo |
| 26.3 | Encoder e odometria | Pulsos por volta, quadratura e sentido, distância, erro acumulado | Disco de encoder girando com os dois canais no osciloscópio |
| 26.4 | Sensores de linha e de distância | Infravermelho refletivo, calibração, limiar com comparador e histerese, ultrassom, ângulo e eco perdido | Sensor refletivo sobre branco, preto e cinza; módulo em 3D |
| 26.5 | Controle em malha fechada e PID | Liga-desliga, proporcional, integral e derivativo na velocidade da roda | Roda com carga variável e os três ganhos para ajustar |
| 26.6 | O robô que segue linha | Barra de sensores, erro ponderado, PID na direção, velocidade base, linha perdida | Pista vista de cima com o robô, os sensores e os ganhos |
| 26.7 | Alimentação e ruído do motor | Queda na partida, reset por subtensão, capacitores, regulador, terra em estrela, baterias de 2 células | Motor partindo e derrubando o microcontrolador |
| 26.8 | Servos e braço robótico | Torque no ombro, cinemática de duas juntas, corrente de travamento, fonte separada | Braço de duas juntas que alcança um ponto |
| 26.9 | Oficina: o robô que sai da pista | Do sintoma ao defeito: sensor descalibrado, motor invertido, bateria fraca, reset, ganho errado | Robô com defeitos sorteados para diagnosticar |

Peças novas: sensor infravermelho refletivo como dispositivo do motor de simulação, módulo sensor de linha em 3D, robô de duas rodas em 3D e o simulador da pista vista de cima.

## Arquivos

- `src/content/modulos/m26-robotica.yaml` e `src/content/trilhas/robotica.yaml` (`grupo: aprofundar`, `ordem: 13`; a trilha de mobilidade elétrica, M25, fica com a 12).
- Aulas em `src/content/aulas/m26-robotica/` e o que elas usam em `src/lessons/m26/`.
- Dispositivo `reflective-sensor` em `src/engine/devices/` e o símbolo em `src/circuit/symbols/`.
- Peças 3D novas em `src/three/parts/`.

## Ordem de produção

1. Peças novas do simulador e do 3D, com testes.
2. Duas aulas-piloto: 26.4 (sensores) e 26.6 (seguidor de linha), para avaliar o nível de realismo (feito).
3. As demais aulas e a oficina.
4. Revisão técnica e de segurança.

## Limites de segurança

| Assunto | O curso ensina | O curso não ensina |
|---|---|---|
| Baterias de lítio no robô | Escolher, ligar com fusível, carregar com carregador próprio, guardar e descartar | Montar pacotes soldando células ou anular a proteção |
| Motores e engrenagens | Testar com as rodas no ar e com a mão longe | Testar segurando o robô pelas rodas |
| Robôs grandes | Princípios que valem em qualquer escala | Robôs de combate, armas ou máquinas que levam pessoas |

Todas as aulas usam baixa tensão (`seguranca: baixa-tensao`). Valores de peças comuns (motorredutor de 6 V, driver de ponte H, sensor refletivo, sensor ultrassônico) aparecem como típicos, sem marca nem número de modelo de fabricante.
