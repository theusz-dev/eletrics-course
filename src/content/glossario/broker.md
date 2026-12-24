---
termo: Broker
resumo: "O servidor central do MQTT: recebe tudo o que os aparelhos publicam e entrega a quem assinou cada assunto."
sinonimos: [broker MQTT, servidor MQTT]
relacionados: [mqtt, topico-mqtt]
aula: m21-casa-inteligente/02-mqtt
---
Numa casa, o broker costuma rodar no mesmo computador pequeno do sistema de automação (o Mosquitto é um dos mais usados). Se ele para, os aparelhos deixam de se falar, por isso o comando que não pode falhar, como o interruptor da parede, fica ligado direto ao relé.
