---
termo: "Taxa monotônica"
resumo: "Regra para dar prioridades a tarefas periódicas: quanto menor o período, maior a prioridade."
sinonimos: ["rate monotonic"]
relacionados: [prazo]
aula: m42-rtos/03-tempo-real-de-verdade
---
Com ela, um conjunto de n tarefas cumpre todos os prazos se a utilização total ficar abaixo de n × (2^(1/n) − 1): 83 % para 2 tarefas, 78 % para 3, perto de 69 % para muitas.
