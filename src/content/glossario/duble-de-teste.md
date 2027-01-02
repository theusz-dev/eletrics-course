---
termo: "Dublê de teste"
resumo: "Peça falsa que substitui uma dependência real num teste, como um driver de sensor que devolve o valor que o teste escolheu."
sinonimos: ["mock", "stub", "fake", "test double"]
relacionados: [teste-unitario, polimorfismo-estatico]
aula: m45-carreira-em-embarcados/03-testes-unitarios
---
Stub devolve respostas prontas; fake tem uma implementação simples; mock confere se foi chamado do jeito esperado.
Com um dublê, dá para testar um driver no computador, sem placa, inclusive situações difíceis de reproduzir na bancada, como temperaturas negativas e falhas do barramento.
