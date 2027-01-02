---
termo: "Inversão de prioridade"
resumo: "Situação em que uma tarefa de prioridade alta espera, na prática, uma de prioridade média, porque a baixa que segura o recurso foi interrompida."
relacionados: [mutex]
aula: m42-rtos/05-semaforos-e-mutex
---
A herança de prioridade resolve: enquanto a baixa segura o mutex que a alta quer, ela roda com a prioridade da alta.
