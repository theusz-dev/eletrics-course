---
termo: Fixture
resumo: "Função do pytest que prepara algo para os testes, como uma porta serial aberta, e arruma tudo no fim."
relacionados: [pytest]
aula: m44-python-para-embarcados/04-pytest
---
O teste pede a fixture pelo nome do parâmetro. O código depois do yield roda mesmo se o teste falhar, por isso é o lugar para desligar fontes e fechar portas.
