import { supabase, supabaseEnabled } from './supabase'
import db from '../db/dexie'

const LAST_SYNC_KEY = 'last_sync_at'

function getLastSync() {
  return localStorage.getItem(LAST_SYNC_KEY) || '1970-01-01T00:00:00Z'
}
function setLastSync() {
  localStorage.setItem(LAST_SYNC_KEY, new Date().toISOString())
}

// ── Push local changes to Supabase ──────────────────────────────────
async function pushTable(table) {
  const pending = await db[table].where('synced').equals(0).toArray()
  if (!pending.length) return

  const rows = pending.map(({ _lid, synced, ...rest }) => rest)
  const { error } = await supabase.from(table).upsert(rows, { onConflict: 'id' })
  if (error) throw error

  const ids = pending.map(r => r._lid)
  await db[table].where('_lid').anyOf(ids).modify({ synced: 1 })
}

// ── Pull remote changes from Supabase ───────────────────────────────
async function pullTable(table, lastSync) {
  const { data, error } = await supabase
    .from(table)
    .select('*')
    .gt('updated_at', lastSync)

  if (error) throw error
  if (!data?.length) return

  for (const row of data) {
    const existing = await db[table].where('id').equals(row.id).first()
    if (existing) {
      await db[table].update(existing._lid, { ...row, synced: 1 })
    } else {
      await db[table].add({ ...row, synced: 1 })
    }
  }
}

// ── Main sync ────────────────────────────────────────────────────────
export async function sync() {
  if (!supabaseEnabled || !supabase) return { ok: false, reason: 'Supabase não configurado' }
  if (!navigator.onLine)              return { ok: false, reason: 'Sem conexão' }

  try {
    const lastSync = getLastSync()

    // Push primeiro, depois pull
    await pushTable('plantoes')
    await pushTable('movimentos')
    await pullTable('plantoes',   lastSync)
    await pullTable('movimentos', lastSync)

    // Sync config
    const configPending = await db.config.where('synced').equals(0).toArray()
    if (configPending.length) {
      const rows = configPending.map(({ synced, ...r }) => r)
      await supabase.from('config').upsert(rows, { onConflict: 'chave' })
      await db.config.where('synced').equals(0).modify({ synced: 1 })
    }

    const { data: remoteConfig } = await supabase.from('config').select('*').gt('updated_at', lastSync)
    if (remoteConfig?.length) {
      for (const row of remoteConfig) {
        await db.config.put({ ...row, synced: 1 })
      }
    }

    setLastSync()
    return { ok: true }
  } catch (err) {
    console.error('[sync]', err)
    return { ok: false, reason: err.message }
  }
}

// Auto-sync ao recuperar conexão
window.addEventListener('online', () => {
  sync().then(r => console.log('[sync] online sync:', r))
})
