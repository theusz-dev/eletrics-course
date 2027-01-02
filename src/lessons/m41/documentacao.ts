/**
 * Lesson 41.8: questions a newcomer asks in the first week, and the kind of
 * document that answers each one. Without documentation, the answer costs
 * reading code and asking someone who may have left.
 */

export type Artifact = 'readme' | 'blocos' | 'sequencia' | 'adr' | 'api';

export const ARTIFACTS: readonly { id: Artifact; label: string }[] = [
  { id: 'readme', label: 'README' },
  { id: 'blocos', label: 'Diagrama de blocos' },
  { id: 'sequencia', label: 'Diagrama de sequência' },
  { id: 'adr', label: 'Registro de decisão (ADR)' },
  { id: 'api', label: 'Comentário da API' },
];

export interface Question {
  id: string;
  ask: string;
  answer: Artifact;
  snippet: string;
  withoutDocs: string;
  minutesWithout: number;
}

export const QUESTIONS: readonly Question[] = [
  {
    id: 'compilar',
    ask: 'Como eu compilo e gravo isto na placa?',
    answer: 'readme',
    snippet:
      'Requisitos: arm-none-eabi-gcc 13, CMake 3.25. `cmake --preset placa-v2 && cmake --build build` e `./tools/gravar.sh`.',
    withoutDocs: 'Tentar, errar a versão do compilador, perguntar no chat da equipe.',
    minutesWithout: 120,
  },
  {
    id: 'quem-fala',
    ask: 'Quais módulos existem e quem fala com quem?',
    answer: 'blocos',
    snippet: 'Aplicação → serviços (log, registro, console) → drivers (sht, w25) → BSP → HAL.',
    withoutDocs: 'Ler os includes de 40 arquivos e desenhar à mão.',
    minutesWithout: 180,
  },
  {
    id: 'boot',
    ask: 'Em que ordem as coisas acontecem quando a placa liga?',
    answer: 'sequencia',
    snippet:
      'main → bsp_iniciar → log_iniciar (lê o log .noinit) → registro_achar_ultimo → sht_iniciar → laço.',
    withoutDocs: 'Pôr breakpoints e seguir o depurador por uma tarde.',
    minutesWithout: 150,
  },
  {
    id: 'por-que',
    ask: 'Por que o I2C roda a 100 kHz se o sensor aceita 400 kHz?',
    answer: 'adr',
    snippet:
      'ADR-007 (março): o cabo do sensor chega a 3 m em campo; a 400 kHz a borda não sobe a tempo. Medido: 620 ns a 2,2 kΩ. Revisitar se o cabo encurtar.',
    withoutDocs:
      'Ninguém lembra. Alguém sobe para 400 kHz, e os equipamentos com cabo longo falham em campo.',
    minutesWithout: 600,
  },
  {
    id: 'contrato',
    ask: 'Posso chamar flash_gravar de dentro de uma interrupção?',
    answer: 'api',
    snippet:
      '/** Grava até 256 bytes. Bloqueia até 3 ms esperando o BUSY. Não chamar de interrupção. @return FLASH_OK, FLASH_ERRO_TEMPO */',
    withoutDocs: 'Ler a função e as que ela chama, e torcer para não ter esquecido nenhuma espera.',
    minutesWithout: 45,
  },
];

export function totalMinutesWithout(): number {
  return QUESTIONS.reduce((s, q) => s + q.minutesWithout, 0);
}
