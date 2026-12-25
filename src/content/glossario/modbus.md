---
termo: Modbus
resumo: "Protocolo simples e aberto de comunicação industrial: um cliente pergunta, o servidor responde, lendo ou escrevendo registradores numerados."
sinonimos: [Modbus RTU, Modbus TCP]
relacionados: [rs-485, crc]
aula: m29-automacao-industrial/08-redes-industriais
---
No Modbus RTU, as mensagens vão em bytes por RS-485, com o endereço do aparelho, a função, os dados e um CRC no fim. No Modbus TCP, as mesmas mensagens vão por Ethernet. O que cada registrador significa está no manual de cada equipamento.
