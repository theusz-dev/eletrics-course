---
termo: Análise estática
resumo: "Verificação do código-fonte por uma ferramenta, sem executar o programa, que procura defeitos como variável sem valor, acesso fora do vetor e ponteiro nulo."
sinonimos: [static analysis]
relacionados: [misra-c, mc-dc]
aula: m53-sistemas-criticos/04-analise-estatica-e-cobertura
---
Exemplos gratuitos: cppcheck, clang-tidy e o -fanalyzer do GCC. As ferramentas rápidas podem dar alarmes falsos; as de prova formal garantem a ausência de certos erros.
