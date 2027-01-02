---
termo: "Preempção"
resumo: "Interromper a tarefa que está rodando para dar a CPU a outra, de prioridade maior, que ficou pronta."
relacionados: [escalonador, condicao-de-corrida]
aula: m42-rtos/02-tarefas-e-escalonador
---
É o que permite a uma tarefa urgente responder em microssegundos mesmo com outras ocupadas. O preço é que qualquer dado compartilhado pode ser interrompido no meio de uma alteração.
