---
termo: "Tarefa"
resumo: "Uma função que roda como se tivesse o processador só para ela, com pilha e prioridade próprias, dentro de um RTOS."
sinonimos: ["thread", "task"]
relacionados: [rtos, escalonador]
aula: m42-rtos/02-tarefas-e-escalonador
---
Uma tarefa está sempre num de quatro estados: rodando, pronta, bloqueada (esperando algo) ou suspensa. No FreeRTOS, é criada com xTaskCreate.
