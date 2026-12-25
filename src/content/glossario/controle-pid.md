---
termo: Controle PID
resumo: 'Forma de calcular a correção de um sistema a partir do erro: uma parte proporcional ao erro (P), uma ao erro acumulado no tempo (I) e uma à velocidade com que o erro muda (D).'
sinonimos: [PID, controlador PID, controle proporcional-integral-derivativo]
relacionados: [realimentacao, malha, pwm]
aula: m26-robotica/06-robo-que-segue-linha
---
É o controle mais usado em robôs, drones, fornos, impressoras 3D e processos industriais. O proporcional dá a força da correção; sozinho, costuma passar do ponto e oscilar quando o sistema demora a responder. O derivativo freia a correção quando o erro já está diminuindo depressa e amortece a oscilação. O integral corrige erros que ficam parados, como uma carga constante, mas pode deixar a resposta lenta e oscilante se for exagerado. Cada termo tem um ganho (Kp, Ki, Kd) que se ajusta no próprio sistema.
