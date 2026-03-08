import { useState, useEffect } from 'react'
import { sync } from '../lib/sync'
import { supabaseEnabled } from '../lib/supabase'

export default function SyncStatus() {
  const [status, setStatus] = useState('idle') // idle | syncing | ok | error | offline
  const [msg, setMsg]       = useState('')

  useEffect(() => {
    setStatus(navigator.onLine ? 'idle' : 'offline')
    const onOnline  = () => setStatus('idle')
    const onOffline = () => setStatus('offline')
    window.addEventListener('online',  onOnline)
    window.addEventListener('offline', onOffline)
    return () => { window.removeEventListener('online', onOnline); window.removeEventListener('offline', onOffline) }
  }, [])

  async function handleSync() {
    if (!supabaseEnabled) { setMsg('Configure o .env com as credenciais Supabase'); return }
    setStatus('syncing')
    const res = await sync()
    if (res.ok) { setStatus('ok'); setTimeout(() => setStatus('idle'), 3000) }
    else        { setStatus('error'); setMsg(res.reason); setTimeout(() => setStatus('idle'), 4000) }
  }

  const icons = { idle: '☁️', syncing: '🔄', ok: '✅', error: '❌', offline: '📵' }
  const tips  = { idle: 'Sincronizar', syncing: 'Sincronizando…', ok: 'Sincronizado!', error: msg, offline: 'Sem conexão' }

  return (
    <button
      onClick={handleSync}
      disabled={status === 'syncing' || status === 'offline'}
      title={tips[status]}
      className="text-xl leading-none disabled:opacity-50"
    >
      <span className={status === 'syncing' ? 'animate-spin inline-block' : ''}>{icons[status]}</span>
    </button>
  )
}
