---
termo: "Última vontade (MQTT)"
resumo: "Mensagem que o cliente deixa com o broker ao conectar, para ser publicada em seu nome se ele sumir sem se despedir."
sinonimos: ["last will", "LWT"]
relacionados: [mqtt]
aula: m43-iot-profissional/04-mqtt-em-producao
---
Usada para marcar um dispositivo como offline. O broker publica a mensagem quando passa 1,5 vez o keep alive sem notícias do cliente.
