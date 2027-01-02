---
termo: "Laço de eventos"
resumo: "Laço que tira eventos de uma fila e entrega cada um aos módulos que o assinam, um de cada vez, até o fim."
sinonimos: ["event loop", "publicar e assinar"]
relacionados: [maquina-de-estados-hierarquica]
aula: m41-arquitetura-de-firmware/04-firmware-orientado-a-eventos
---
Cada tratador roda até terminar (run to completion), então um tratador lento atrasa todos os eventos da fila. Tratadores curtos e trabalho pesado fora deles (DMA, tarefas) mantêm o sistema responsivo.
