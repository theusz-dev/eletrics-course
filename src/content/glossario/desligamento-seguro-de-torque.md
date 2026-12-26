---
termo: Desligamento seguro de torque
resumo: "Entrada de segurança do inversor (STO) que corta a energia que o motor recebe para produzir torque, por um caminho de segurança separado do comando comum."
sinonimos: [STO, safe torque off]
relacionados: [inversor-de-frequencia, rele-de-seguranca]
aula: m29-automacao-industrial/07-inversor-comandado-pelo-clp
---
Tirar o sinal de "gira" do inversor é um comando de operação: um defeito no CLP, no fio ou num parâmetro pode manter o motor girando. A entrada STO bloqueia os pulsos que acionam os transistores de saída por um circuito próprio, feito para segurança, e costuma ser ligada a um relé de segurança. O motor para sem torque, mas o inversor continua ligado à rede: para mexer nos bornes de força ainda é preciso desligar, bloquear e esperar a descarga dos capacitores. Como ligar a entrada e se ela basta para a máquina depende do manual do inversor e da análise de riscos.
