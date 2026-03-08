import Dexie from 'dexie'

export const db = new Dexie('FinanceiroApp')

db.version(1).stores({
  config:     '&chave, valor, updated_at, synced',
  plantoes:   '++_lid, id, data, turno, local, observacao, valor_bruto, mes_competencia, mes_recebimento, updated_at, deleted_at, synced',
  movimentos: '++_lid, id, data, mes_referencia, tipo, categoria, descricao, valor_informado, valor_ajustado, updated_at, deleted_at, synced',
})

// Seed de config padrão se não existir
db.on('populate', async () => {
  const defaults = [
    { chave: 'plantao_dia',     valor: 2824.18 },
    { chave: 'plantao_noite',   valor: 3018.20 },
    { chave: 'plantao_fds',     valor: 3412.93 },
    { chave: 'plantao_feriado', valor: 4449.28 },
    { chave: 'taxa_cemerge',    valor: 0.1165  },
  ]
  for (const row of defaults) {
    await db.config.put({ ...row, updated_at: new Date().toISOString(), synced: 0 })
  }
})

export default db
