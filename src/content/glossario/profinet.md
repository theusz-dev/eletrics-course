---
termo: PROFINET
resumo: "Rede Ethernet industrial muito usada com CLPs, que troca dados cíclicos com cada aparelho e tem versões para tempo real sincronizado."
sinonimos: [PROFINET IO, PROFINET RT, PROFINET IRT]
relacionados: [ethercat, clp]
aula: m50-redes-industriais-no-firmware/06-ethernet-industrial
---
Cada aparelho vem com um arquivo de descrição (GSDML) que a ferramenta do CLP lê para saber que dados ele troca. O modo RT usa a Ethernet comum com prioridade; o IRT reserva fatias de tempo para ciclos sincronizados.
