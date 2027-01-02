---
termo: Polarização do barramento
resumo: "Resistores que puxam o fio A para cima e o B para baixo numa linha RS-485, para que ela fique num nível definido quando ninguém transmite."
sinonimos: [fail-safe, bias, resistores de polarização]
relacionados: [rs-485, pull-up]
aula: m50-redes-industriais-no-firmware/02-rs485-robusto
---
Sem ela, a diferença entre A e B fica perto de zero nos intervalos entre mensagens, e o receptor pode ler ruído como bytes. Os resistores são calculados junto com a terminação, porque ela divide a tensão de polarização.
