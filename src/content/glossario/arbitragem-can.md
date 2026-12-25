---
termo: Arbitragem (CAN)
resumo: Regra que decide quem continua transmitindo quando duas centrais começam ao mesmo tempo; vence o identificador de menor número.
sinonimos: [arbitragem de barramento, prioridade CAN]
relacionados: [rede-can]
aula: m22-automotiva/07-rede-can
---
O bit 0 (dominante) se impõe sobre o bit 1 (recessivo). Quem envia 1 e lê 0 para de transmitir e tenta de novo depois, sem estragar a mensagem de quem venceu.
