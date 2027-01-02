---
termo: "EXC_RETURN"
resumo: "O valor especial que o processador põe no LR ao entrar numa exceção. Quando o tratador faz bx lr com ele, o hardware desempilha e volta."
relacionados: [tabela-de-vetores]
aula: m46-assembly-arm/05-interrupcoes-no-processador
---
0xFFFFFFF9 volta ao modo thread com a MSP; 0xFFFFFFFD, com a PSP; 0xFFFFFFF1, a outra exceção. Com quadro de ponto flutuante, o bit 4 fica em zero.
