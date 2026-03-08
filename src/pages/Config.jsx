import { useState, useEffect } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import db from '../db/dexie'
import { fmtMoeda } from '../utils/calculos'

const CAMPOS = [
  { chave: 'plantao_dia',     label: 'Plantão Dia',     tipo: 'moeda', icon: '🌅' },
  { chave: 'plantao_noite',   label: 'Plantão Noite',   tipo: 'moeda', icon: '🌙' },
  { chave: 'plantao_fds',     label: 'Plantão FDS',     tipo: 'moeda', icon: '📅' },
  { chave: 'plantao_feriado', label: 'Plantão Feriado', tipo: 'moeda', icon: '🎉' },
  { chave: 'taxa_cemerge',    label: 'Taxa Cemerge',    tipo: 'pct',   icon: '🏥' },
]

export default function Config() {
  const rows    = useLiveQuery(() => db.config.toArray(), []) ?? []
  const [form, setForm]       = useState({})
  const [saved, setSaved]     = useState(false)
  const [editando, setEditando] = useState(null)

  useEffect(() => {
    const map = Object.fromEntries(rows.map(r => [r.chave, r.valor]))
    setForm(map)
  }, [rows])

  async function salvar() {
    const now = new Date().toISOString()
    for (const { chave } of CAMPOS) {
      const val = parseFloat(String(form[chave]).replace(',', '.'))
      if (!isNaN(val)) {
        await db.config.put({ chave, valor: val, updated_at: now, synced: 0 })
      }
    }
    setEditando(null)
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  function campo(chave, val) { setForm(f => ({ ...f, [chave]: val })) }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-gray-700">Configurações</h2>
        {saved && <span className="text-xs text-green-600 font-semibold">✅ Salvo!</span>}
      </div>

      <p className="text-xs text-gray-400">
        Estes valores são usados para calcular automaticamente o valor bruto de cada plantão
        e a taxa de retenção do Cemerge.
      </p>

      {/* Valores de plantão */}
      <div className="card space-y-0 p-0 overflow-hidden">
        <p className="text-xs font-bold text-gray-400 px-4 pt-4 pb-2 uppercase tracking-wide">
          Valores por Turno
        </p>
        {CAMPOS.filter(c => c.tipo === 'moeda').map(({ chave, label, icon }, i) => (
          <div key={chave}
            className={`flex items-center justify-between px-4 py-3 ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
            <div className="flex items-center gap-3">
              <span className="text-2xl">{icon}</span>
              <span className="text-sm font-medium text-gray-700">{label}</span>
            </div>
            {editando === chave ? (
              <input
                type="number"
                inputMode="decimal"
                value={form[chave] ?? ''}
                onChange={e => campo(chave, e.target.value)}
                onBlur={salvar}
                autoFocus
                className="input w-32 text-right text-sm"
                step="0.01"
              />
            ) : (
              <button
                onClick={() => setEditando(chave)}
                className="text-sm font-bold text-primary bg-blue-50 px-3 py-1.5 rounded-lg hover:bg-blue-100 transition-colors"
              >
                {fmtMoeda(form[chave] ?? 0)}
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Taxa Cemerge */}
      <div className="card space-y-0 p-0 overflow-hidden">
        <p className="text-xs font-bold text-gray-400 px-4 pt-4 pb-2 uppercase tracking-wide">
          Taxa Cemerge
        </p>
        {CAMPOS.filter(c => c.tipo === 'pct').map(({ chave, label, icon }) => (
          <div key={chave} className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="text-2xl">{icon}</span>
              <div>
                <span className="text-sm font-medium text-gray-700">{label}</span>
                <p className="text-xs text-gray-400">Retenção aplicada sobre o bruto</p>
              </div>
            </div>
            {editando === chave ? (
              <input
                type="number"
                inputMode="decimal"
                value={form[chave] != null ? (form[chave] * 100).toFixed(4) : ''}
                onChange={e => campo(chave, parseFloat(e.target.value) / 100)}
                onBlur={salvar}
                autoFocus
                className="input w-24 text-right text-sm"
                step="0.0001"
                min="0"
                max="100"
              />
            ) : (
              <button
                onClick={() => setEditando(chave)}
                className="text-sm font-bold text-primary bg-blue-50 px-3 py-1.5 rounded-lg hover:bg-blue-100 transition-colors"
              >
                {form[chave] != null ? `${(form[chave] * 100).toFixed(2)}%` : '—'}
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Info Supabase */}
      <div className="card bg-yellow-50 border-yellow-100 space-y-2">
        <p className="text-xs font-bold text-yellow-700">☁️ Sincronização Supabase</p>
        <p className="text-xs text-yellow-600 leading-relaxed">
          Para ativar a sincronização entre dispositivos, crie um arquivo <code className="bg-yellow-100 px-1 rounded">.env</code> na raiz do projeto com:
        </p>
        <pre className="text-xs bg-yellow-100 rounded-lg p-2 text-yellow-800 overflow-x-auto">
{`VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=sua_chave`}
        </pre>
        <p className="text-xs text-yellow-600">
          Depois toque no ícone ☁️ no topo para sincronizar.
        </p>
      </div>

      {/* SQL para Supabase */}
      <div className="card space-y-2">
        <p className="text-xs font-bold text-gray-500">🛠️ SQL para criar tabelas no Supabase</p>
        <pre className="text-xs bg-gray-50 rounded-lg p-3 overflow-x-auto text-gray-600 leading-relaxed">
{`create table plantoes (
  id uuid primary key,
  data text, turno text, local text,
  observacao text, valor_bruto numeric,
  mes_competencia text, mes_recebimento text,
  updated_at timestamptz, deleted_at timestamptz
);

create table movimentos (
  id uuid primary key,
  data text, mes_referencia text, tipo text,
  categoria text, descricao text,
  valor_informado numeric, valor_ajustado numeric,
  updated_at timestamptz, deleted_at timestamptz
);

create table config (
  chave text primary key,
  valor numeric, updated_at timestamptz
);`}
        </pre>
      </div>
    </div>
  )
}
