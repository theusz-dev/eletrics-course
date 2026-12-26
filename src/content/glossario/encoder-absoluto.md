---
termo: Encoder absoluto
resumo: "Encoder que dá um código diferente para cada posição do eixo e por isso sabe onde está logo ao ligar."
sinonimos: [codificador absoluto]
relacionados: [encoder-incremental, contador-rapido]
aula: m29-automacao-industrial/04-encoder-e-contagem-rapida
---
O encoder incremental só manda pulsos e esquece a posição quando a máquina desliga: ao religar, ela precisa buscar a referência. O encoder absoluto lê no disco um código próprio de cada posição, então não precisa dessa busca. Os de várias voltas também contam quantas voltas o eixo deu. Costumam mandar a posição por uma interface serial ou por rede, e não por pulsos simples.
