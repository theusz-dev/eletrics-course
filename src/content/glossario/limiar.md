---
termo: Limiar
resumo: 'Valor que separa duas respostas de um circuito ou programa: acima dele, uma decisão; abaixo, a outra. Num sensor com comparador, costuma ser ajustado num trimpot.'
sinonimos: [threshold, ponto de disparo, limite]
relacionados: [comparador, histerese, sensor-refletivo]
aula: m26-robotica/04-sensores-de-linha-e-distancia
---
No sensor de linha, o limiar é a tensão que decide entre "branco" e "preto". Escolhido no meio do caminho entre as duas leituras, ele dá margem para as duas mudarem um pouco com a luz e a altura. Quando o sinal fica parado perto do limiar, a saída pode ficar trocando de estado; a histerese, com dois limiares separados, resolve isso.
