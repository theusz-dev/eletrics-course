---
termo: "QoS do MQTT"
resumo: "O nível de garantia de entrega de uma mensagem MQTT: 0 (no máximo uma vez), 1 (pelo menos uma vez) ou 2 (exatamente uma vez)."
relacionados: [mqtt, broker]
aula: m43-iot-profissional/04-mqtt-em-producao
---
O QoS vale por trecho: do publicador ao broker e do broker ao assinante. Com QoS 1, mensagens repetidas acontecem, e quem recebe precisa saber descartá-las.
