---
termo: Gerber
resumo: Formato de arquivo que descreve cada camada de uma placa de circuito impresso para a fábrica, como cobre, máscara, serigrafia e contorno.
sinonimos: [arquivo Gerber, RS-274X]
relacionados: [placa-de-circuito-impresso, mascara-de-solda, serigrafia]
aula: m24-projeto-de-placas/05-conferir-e-fabricar
---
Cada arquivo Gerber é um desenho de uma única camada. Os furos vão num arquivo separado, normalmente no formato Excellon.

O pacote enviado à fábrica é um `.zip` com todos eles. Antes de enviar, abra o pacote num visualizador de Gerber: ele mostra o que a fábrica vai receber, que nem sempre é o que aparece no editor.
