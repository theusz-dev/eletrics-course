---
termo: "Atualização remota (OTA)"
resumo: "Atualizar o firmware de um aparelho pela rede, sem alguém ir até ele."
sinonimos: ["over the air", "FOTA"]
relacionados: [rollback]
aula: m43-iot-profissional/07-atualizacao-ota
---
O jeito seguro usa duas partições: a imagem nova vai para a que não está rodando, é verificada e só vira a oficial depois de um autoteste. Se falhar, o bootloader volta para a anterior.
