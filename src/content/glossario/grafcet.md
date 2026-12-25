---
termo: GRAFCET
resumo: "Forma de desenhar uma sequência de máquina em etapas, cada uma com suas ações, ligadas por transições com condições."
sinonimos: [SFC, diagrama funcional sequencial]
relacionados: [ladder, maquina-de-estados]
aula: m29-automacao-industrial/05-sequencias-com-grafcet
---
É descrito pela norma IEC 60848 e deu origem ao SFC, uma das linguagens da IEC 61131-3. Só uma etapa (ou um grupo previsto) fica ativa por vez; a seguinte só ativa quando a condição da transição fica verdadeira. Traduz-se para Ladder com um bit de memória por etapa.
