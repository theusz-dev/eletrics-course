---
termo: Sinal de 4 a 20 mA
resumo: "Forma padrão de levar uma medida pela fábrica: o transmissor controla uma corrente entre 4 mA (início da faixa) e 20 mA (fim da faixa)."
sinonimos: [4-20 mA, laço de corrente, zero vivo]
relacionados: [escalonamento, conversor-analogico-digital, variavel-de-processo]
aula: m29-automacao-industrial/02-sinais-analogicos
---
A corrente é a mesma em todo o laço, então a resistência do cabo e o ruído pesam menos do que num sinal de tensão. Como o zero da medida é 4 mA, e não 0 mA, um fio rompido aparece como 0 mA e o programa sabe que é defeito, não uma leitura no início da faixa. Nos transmissores de dois fios, a mesma corrente alimenta o próprio transmissor.
