---
termo: CRC
resumo: "Número calculado a partir dos bytes de uma mensagem e enviado junto com ela, para o receptor descobrir se algum bit chegou errado."
sinonimos: [verificação de redundância cíclica, checksum]
relacionados: [modbus, rede-can]
aula: m29-automacao-industrial/08-redes-industriais
---
O receptor refaz a conta com o que chegou; se não bater, descarta a mensagem. No Modbus RTU são dois bytes (CRC-16) no fim de cada mensagem. Na rede CAN, o CRC faz parte de cada quadro.
