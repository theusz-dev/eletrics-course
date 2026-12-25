---
termo: Contador rápido
resumo: "Entrada especial do CLP que conta pulsos por hardware, independente da varredura do programa."
sinonimos: [HSC, entrada de contagem rápida]
relacionados: [encoder-incremental, ciclo-de-varredura]
aula: m29-automacao-industrial/04-encoder-e-contagem-rapida
---
Uma entrada comum só é lida uma vez por varredura: um pulso que começa e termina entre duas leituras se perde. O contador rápido conta cada borda na hora, até a frequência máxima indicada no manual do CLP, e o programa só lê o total.
