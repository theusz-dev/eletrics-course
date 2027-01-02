---
termo: "Fila (RTOS)"
resumo: "Estrutura do RTOS que passa dados de uma tarefa para outra, por cópia, com bloqueio quando está vazia ou cheia."
sinonimos: ["queue"]
relacionados: [tarefa]
aula: m42-rtos/04-filas
---
No FreeRTOS, xQueueSend e xQueueReceive, com um tempo limite. É a forma mais segura de comunicação entre tarefas, porque nenhuma das duas mexe nos dados da outra.
