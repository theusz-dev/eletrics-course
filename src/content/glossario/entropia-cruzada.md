---
termo: Entropia cruzada
resumo: "Medida do erro de um classificador: pequena quando o modelo dá confiança alta à resposta certa, grande quando dá confiança alta à errada."
sinonimos: [cross-entropy, log loss]
relacionados: [gradiente-descendente, rede-neural, epoca]
aula: m32-ia-em-microcontroladores/03-como-uma-rede-aprende
---
Para um exemplo cuja resposta certa recebeu confiança p, o erro é −ln p. O treinamento tenta diminuir a média desse erro sobre todos os exemplos.
