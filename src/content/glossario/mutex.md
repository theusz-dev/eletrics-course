---
termo: "Mutex"
resumo: "Trava de exclusão mútua: só a tarefa que pegou pode soltar, e o RTOS aplica herança de prioridade enquanto ela segura."
relacionados: [semaforo, inversao-de-prioridade]
aula: m42-rtos/05-semaforos-e-mutex
---
Protege um recurso usado por várias tarefas, como um barramento SPI. Deve ser segurado pelo menor tempo possível, e nunca dentro de uma interrupção.
