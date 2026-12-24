---
termo: MQTT
resumo: "Protocolo leve de mensagens usado em automação: cada aparelho publica em tópicos e recebe só os que assinou, sempre por meio de um servidor central, o broker."
sinonimos: [Message Queuing Telemetry Transport]
relacionados: [broker, topico-mqtt, wi-fi]
aula: m21-casa-inteligente/02-mqtt
---
O MQTT foi criado para ligações lentas e aparelhos pequenos: as mensagens têm poucos bytes de cabeçalho. Ele trabalha sobre a rede TCP/IP, normalmente na porta 1883, ou 8883 com criptografia. Sensores, relés e sistemas de automação como o Home Assistant conversam por ele sem precisar conhecer uns aos outros.
