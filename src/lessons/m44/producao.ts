/**
 * Lesson 44.7: a production line script. Each board is detected, flashed,
 * verified, gets a serial number, runs the factory test and becomes one line
 * in the CSV record. Two stations can share the work; where the serial
 * number counter lives decides whether two boards get the same number.
 * Pure; tested in m44.test.ts.
 */

export type Contador = 'local' | 'central';

export type Destino = 'aprovada' | 'reprovada' | 'nao-detectada';

export interface PlacaLote {
  /** Label on the panel, before it has a serial number. */
  posicao: number;
  /** What happens at each step on the bench. */
  detecta: boolean;
  /** Verification fails this many times before the flash works. */
  falhasDeGravacao: number;
  /** Current measured in the factory test, mA. */
  consumo: number;
}

/** A lot of 8 boards, the same in every run so the lesson can cite it. */
export const LOTE: PlacaLote[] = [
  { posicao: 1, detecta: true, falhasDeGravacao: 0, consumo: 4.1 },
  { posicao: 2, detecta: true, falhasDeGravacao: 0, consumo: 4.3 },
  { posicao: 3, detecta: true, falhasDeGravacao: 1, consumo: 4.0 },
  { posicao: 4, detecta: true, falhasDeGravacao: 0, consumo: 4.2 },
  { posicao: 5, detecta: true, falhasDeGravacao: 0, consumo: 4.4 },
  { posicao: 6, detecta: true, falhasDeGravacao: 0, consumo: 17.9 },
  { posicao: 7, detecta: true, falhasDeGravacao: 0, consumo: 4.1 },
  { posicao: 8, detecta: false, falhasDeGravacao: 0, consumo: 0 },
];

export const CONSUMO_MAX = 8; // mA
export const TENTATIVAS_GRAVACAO = 3;
export const PRIMEIRO_SN = 1201;
export const VERSAO_FW = '1.3.1';

export interface Registro {
  estacao: 'A' | 'B';
  posicao: number;
  sn: string | '';
  destino: Destino;
  gravacoes: number;
  consumo: number | null;
  motivo: string;
  /** True when another board of the lot got the same serial number. */
  duplicado: boolean;
}

export const sn = (n: number) => `EC-2701-${String(n).padStart(6, '0')}`;

/**
 * Runs the lot. With two stations, odd positions go to A and even to B.
 * A `local` counter is a file on each station's computer: both start at the
 * same number. A `central` counter is one place that hands out the next
 * number to whoever asks, so numbers never repeat.
 */
export function rodarLote(estacoes: 1 | 2, contador: Contador): Registro[] {
  const locais = { A: PRIMEIRO_SN, B: PRIMEIRO_SN };
  let central = PRIMEIRO_SN;
  const registros: Registro[] = [];

  for (const p of LOTE) {
    const estacao: 'A' | 'B' = estacoes === 2 && p.posicao % 2 === 0 ? 'B' : 'A';
    const base = { estacao, posicao: p.posicao, duplicado: false };
    if (!p.detecta) {
      registros.push({
        ...base,
        sn: '',
        destino: 'nao-detectada',
        gravacoes: 0,
        consumo: null,
        motivo: 'gravador não achou o chip',
      });
      continue;
    }
    const gravacoes = Math.min(p.falhasDeGravacao + 1, TENTATIVAS_GRAVACAO);
    // The number is taken after the flash works and never given back.
    let n: number;
    if (contador === 'central') n = central++;
    else n = locais[estacao]++;
    const passou = p.consumo <= CONSUMO_MAX;
    registros.push({
      ...base,
      sn: sn(n),
      destino: passou ? 'aprovada' : 'reprovada',
      gravacoes,
      consumo: p.consumo,
      motivo: passou
        ? p.falhasDeGravacao
          ? `verificação falhou ${p.falhasDeGravacao}x, gravou na ${gravacoes}ª`
          : ''
        : `consumo ${String(p.consumo).replace('.', ',')} mA > ${CONSUMO_MAX} mA`,
    });
  }
  const vistos = new Map<string, number>();
  for (const r of registros) if (r.sn) vistos.set(r.sn, (vistos.get(r.sn) ?? 0) + 1);
  for (const r of registros) r.duplicado = r.sn !== '' && (vistos.get(r.sn) ?? 0) > 1;
  return registros;
}

export interface Resumo {
  aprovadas: number;
  reprovadas: number;
  naoDetectadas: number;
  duplicados: number;
  /** First-pass yield: approved / boards that reached the test, %. */
  rendimento: number;
}

export function resumir(rs: readonly Registro[]): Resumo {
  const aprovadas = rs.filter((r) => r.destino === 'aprovada').length;
  const reprovadas = rs.filter((r) => r.destino === 'reprovada').length;
  return {
    aprovadas,
    reprovadas,
    naoDetectadas: rs.filter((r) => r.destino === 'nao-detectada').length,
    duplicados: rs.filter((r) => r.duplicado).length,
    rendimento: Math.round((100 * aprovadas) / Math.max(1, aprovadas + reprovadas)),
  };
}

/** The CSV the script appends to, one line per board. */
export function csv(rs: readonly Registro[]): string[] {
  return [
    'estacao,posicao,numero_de_serie,firmware,gravacoes,consumo_mA,resultado,motivo',
    ...rs.map((r) =>
      [
        r.estacao,
        r.posicao,
        r.sn,
        r.destino === 'nao-detectada' ? '' : VERSAO_FW,
        r.gravacoes,
        r.consumo === null ? '' : r.consumo.toFixed(1),
        r.destino.toUpperCase(),
        r.motivo,
      ].join(','),
    ),
  ];
}

export const PRODUCAO_PY = `def produzir_uma(estacao):
    porta = esperar_placa(timeout=10)               # operador encaixa a placa
    for tentativa in range(1, 4):
        r = subprocess.run(["esptool", "--port", porta, "write-flash",
                            "0x0", "firmware-1.3.1.bin"])
        if r.returncode == 0:                        # esptool já verifica
            break
    else:
        return registrar(estacao, sn="", resultado="FALHA_GRAVACAO")

    sn = proximo_numero_de_serie()                  # vem do contador central
    gravar_sn(porta, sn)                            # na área de dados da flash
    consumo = medir_consumo_mA()
    resultado = "APROVADA" if consumo <= 8.0 else "REPROVADA"
    registrar(estacao, sn, resultado, consumo)      # uma linha no CSV
    etiqueta(sn) if resultado == "APROVADA" else alarme()`;
