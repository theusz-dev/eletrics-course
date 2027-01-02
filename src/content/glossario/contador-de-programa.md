---
termo: "Contador de programa (PC)"
resumo: "O registrador que guarda o endereço da próxima instrução a buscar. No ARM, é o r15."
sinonimos: ["PC", "r15"]
relacionados: [pipeline, registrador]
aula: m46-assembly-arm/01-como-um-processador-executa
---
Um desvio é só escrever um valor novo no PC. Ler o PC numa instrução Thumb dá o endereço dela mais 4, por causa do pipeline.
