---
termo: "Máquina de estados hierárquica"
resumo: "Máquina de estados em que estados podem conter outros estados, que herdam as transições do estado pai."
sinonimos: ["statechart"]
relacionados: [maquina-de-estados]
aula: m41-arquitetura-de-firmware/03-maquinas-de-estado-hierarquicas
---
Um evento que nenhum subestado trata sobe para o pai. Assim, "desligar" é escrito uma vez no estado Ligada, e vale para todos os estados dentro dele. Os diagramas desse tipo se chamam statecharts.
