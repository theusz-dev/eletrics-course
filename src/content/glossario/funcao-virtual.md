---
termo: "Função virtual"
resumo: "Função de uma classe C++ que as classes derivadas podem substituir, chamada por meio de uma tabela de endereços (vtable) escolhida enquanto o programa roda."
sinonimos: ["vtable", "polimorfismo dinâmico"]
relacionados: [polimorfismo-estatico, callback]
aula: m48-cpp-para-embarcados/06-polimorfismo-estatico
---
Custa uma tabela na flash, um ponteiro de 4 bytes por objeto e uma chamada indireta, que impede o compilador de otimizar através dela.
