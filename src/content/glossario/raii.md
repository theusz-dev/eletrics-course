---
termo: "RAII"
resumo: "Técnica do C++ em que um objeto pega um recurso no construtor e o devolve no destrutor, que roda sozinho por qualquer caminho de saída do bloco."
sinonimos: ["Resource Acquisition Is Initialization"]
relacionados: [interrupcao]
aula: m48-cpp-para-embarcados/02-classes-e-raii
---
Usada em firmware para seções críticas, mutex e chip select que não dá para esquecer de soltar. Não custa nada a mais que o código escrito à mão.
