---
termo: "Notificação de tarefa"
resumo: "Mecanismo do FreeRTOS para uma interrupção ou tarefa acordar diretamente outra tarefa, sem criar um semáforo."
relacionados: [semaforo]
aula: m42-rtos/06-interrupcoes-no-rtos
---
vTaskNotifyGiveFromISR e ulTaskNotifyTake. Gasta menos RAM e é mais rápido que um semáforo, mas só tem um destinatário.
