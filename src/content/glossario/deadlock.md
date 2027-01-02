---
termo: "Deadlock"
resumo: "Travamento em que duas ou mais tarefas esperam, cada uma, um recurso que a outra segura, para sempre."
sinonimos: ["impasse"]
relacionados: [mutex]
aula: m42-rtos/08-deadlock-e-corridas
---
A prevenção clássica é pegar os mutex sempre na mesma ordem. Um tempo limite em cada espera transforma o travamento silencioso num erro que aparece no log.
