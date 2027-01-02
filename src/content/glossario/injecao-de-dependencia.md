---
termo: "Injeção de dependência"
resumo: "Passar para um módulo, de fora, aquilo de que ele depende, em vez de ele mesmo escolher."
relacionados: [acoplamento, driver]
aula: m41-arquitetura-de-firmware/05-interfaces-em-c
---
Em C, costuma ser um ponteiro para uma struct de ponteiros para função. O driver recebe o barramento; a aplicação recebe o sensor. No teste, o que se injeta é uma imitação.
