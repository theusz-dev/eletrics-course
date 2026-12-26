---
termo: Netlist
resumo: 'Lista de todas as ligações de um circuito: para cada rede (VCC, GND, BASE…), quais pinos de quais peças estão ligados nela. É o que o programa de placas recebe do esquema.'
sinonimos: [lista de redes, lista de ligações]
relacionados: [esquema-eletrico, trilha]
aula: m24-projeto-de-placas/02-esquema-no-kicad
---
O desenho do esquema é para pessoas; a netlist é para o programa. Dois pinos com o mesmo rótulo entram na mesma rede, mesmo sem fio desenhado entre eles. Um rótulo digitado errado (`GMD` em vez de `GND`) cria uma rede nova, e o pino fica solto na placa.
