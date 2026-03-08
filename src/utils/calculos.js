// ── Formatação ──────────────────────────────────────────────────────
export function fmtMoeda(valor) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor ?? 0)
}

export function fmtData(dataStr) {
  if (!dataStr) return '—'
  const d = new Date(dataStr + 'T00:00:00')
  return d.toLocaleDateString('pt-BR')
}

export function fmtMes(mesStr) {
  if (!mesStr) return '—'
  const [ano, mes] = mesStr.split('-')
  return `${mes}/${ano}`
}

// ── Mês de competência/recebimento ──────────────────────────────────
export function mesCompetencia(dataStr) {
  if (!dataStr) return ''
  const d = new Date(dataStr + 'T00:00:00')
  const m = String(d.getMonth() + 1).padStart(2, '0')
  return `${d.getFullYear()}-${m}`
}

export function mesRecebimento(dataStr) {
  if (!dataStr) return ''
  const d = new Date(dataStr + 'T00:00:00')
  d.setMonth(d.getMonth() + 1)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  return `${d.getFullYear()}-${m}`
}

export function mesLabel(mesStr) {
  // "2026-03" → "Mar/2026"
  if (!mesStr) return ''
  const meses = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']
  const [ano, mes] = mesStr.split('-')
  return `${meses[parseInt(mes) - 1]}/${ano}`
}

// ── Valor do plantão por turno ───────────────────────────────────────
export function valorPlantao(turno, config) {
  const map = {
    'Dia':     config?.plantao_dia     ?? 2824.18,
    'Noite':   config?.plantao_noite   ?? 3018.20,
    'FDS':     config?.plantao_fds     ?? 3412.93,
    'Feriado': config?.plantao_feriado ?? 4449.28,
  }
  return map[turno] ?? 0
}

// ── IRRF progressivo 2025 ────────────────────────────────────────────
export function calcIRRF(baseCalculo) {
  const b = baseCalculo ?? 0
  if (b > 4664.68) return b * 0.275 - 896.00
  if (b > 3751.05) return b * 0.225 - 662.77
  if (b > 2826.65) return b * 0.15  - 381.44
  if (b > 2259.20) return b * 0.075 - 169.44
  return 0
}

// ── Cálculo Cemerge por mês ──────────────────────────────────────────
export function calcCemerge(plantoesMes, taxaCemerge = 0.1165) {
  const bruto = plantoesMes.reduce((s, p) => s + (p.valor_bruto ?? 0), 0)
  const taxa  = bruto * taxaCemerge
  const base  = bruto - taxa
  const irrf  = calcIRRF(base)
  const liquido = bruto - taxa - irrf
  return { bruto, taxa, base, irrf, liquido }
}

// ── Agrupamento de plantões por mês de recebimento ───────────────────
export function agruparPlantoesPorMes(plantoes) {
  const map = {}
  for (const p of plantoes) {
    if (!p.mes_recebimento || p.deleted_at) continue
    if (!map[p.mes_recebimento]) map[p.mes_recebimento] = []
    map[p.mes_recebimento].push(p)
  }
  return map
}

// ── Saldo mensal do Dashboard ────────────────────────────────────────
export function calcDashboard(movimentos, plantoes, configMap) {
  const taxa = configMap?.taxa_cemerge ?? 0.1165

  // meses únicos
  const mesesSet = new Set()
  movimentos.filter(m => !m.deleted_at && m.mes_referencia).forEach(m => mesesSet.add(m.mes_referencia))
  plantoes.filter(p => !p.deleted_at && p.mes_recebimento).forEach(p => mesesSet.add(p.mes_recebimento))

  const meses = Array.from(mesesSet).sort()

  return meses.map(mes => {
    const movsMes = movimentos.filter(m => !m.deleted_at && m.mes_referencia === mes)
    const receitasMov = movsMes.filter(m => m.tipo !== 'Despesa').reduce((s, m) => s + Math.abs(m.valor_informado ?? 0), 0)
    const despesas    = movsMes.filter(m => m.tipo === 'Despesa').reduce((s, m) => s + Math.abs(m.valor_informado ?? 0), 0)
    const saldoMov    = receitasMov - despesas

    const plantoesMes = plantoes.filter(p => !p.deleted_at && p.mes_recebimento === mes)
    const cem         = calcCemerge(plantoesMes, taxa)

    const saldoTotal  = saldoMov + cem.liquido

    return { mes, receitasMov, despesas, saldoMov, cemerge: cem, saldoTotal }
  })
}
