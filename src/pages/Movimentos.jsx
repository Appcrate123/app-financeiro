import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { v4 as uuid } from 'uuid'
import db from '../db/dexie'
import Modal from '../components/Modal'
import { fmtMoeda, fmtData, mesLabel, mesCompetencia } from '../utils/calculos'

const TIPOS = ['Receita Fixa', 'Receita Extra', 'Despesa']
const CATS  = ['Salário','Plantão Extra','Moradia','Alimentação','Transporte',
               'Cartão','Saúde','Educação','Lazer','Viagem','Investimento','Impostos','Outros']

const EMPTY = { data: '', tipo: 'Receita Fixa', categoria: 'Salário', descricao: '', valor: '' }

const TIPO_ICON = { 'Receita Fixa': '💰', 'Receita Extra': '💵', 'Despesa': '💸' }
const TIPO_COLOR = { 'Receita Fixa': 'text-green-600', 'Receita Extra': 'text-blue-600', 'Despesa': 'text-red-500' }

export default function Movimentos() {
  const [modal,   setModal]   = useState(false)
  const [form,    setForm]    = useState(EMPTY)
  const [editId,  setEditId]  = useState(null)
  const [filtroMes, setFiltroMes] = useState('')
  const [filtroTipo, setFiltroTipo] = useState('')

  const movimentos = useLiveQuery(
    () => db.movimentos.filter(m => !m.deleted_at).reverse().sortBy('data'), []
  ) ?? []

  const meses = [...new Set(movimentos.map(m => m.mes_referencia).filter(Boolean))].sort().reverse()

  let lista = movimentos
  if (filtroMes)  lista = lista.filter(m => m.mes_referencia === filtroMes)
  if (filtroTipo) lista = lista.filter(m => m.tipo === filtroTipo)

  const totalReceitas = lista.filter(m => m.tipo !== 'Despesa').reduce((s, m) => s + Math.abs(m.valor_informado ?? 0), 0)
  const totalDespesas = lista.filter(m => m.tipo === 'Despesa').reduce((s, m) => s + Math.abs(m.valor_informado ?? 0), 0)

  function fechar()    { setModal(false) }
  function campo(k, v) { setForm(f => ({ ...f, [k]: v })) }

  async function salvar() {
    if (!form.data || !form.valor) return
    const val  = parseFloat(String(form.valor).replace(',', '.'))
    const ajus = form.tipo === 'Despesa' ? -Math.abs(val) : Math.abs(val)
    const now  = new Date().toISOString()
    const row  = {
      id:              editId ?? uuid(),
      data:            form.data,
      mes_referencia:  mesCompetencia(form.data),
      tipo:            form.tipo,
      categoria:       form.categoria,
      descricao:       form.descricao,
      valor_informado: val,
      valor_ajustado:  ajus,
      updated_at:      now,
      deleted_at:      null,
      synced:          0,
    }
    if (editId) await db.movimentos.where('id').equals(editId).modify(row)
    else        await db.movimentos.add(row)
    fechar()
  }

  function editar(m) {
    setForm({ data: m.data, tipo: m.tipo, categoria: m.categoria, descricao: m.descricao ?? '', valor: String(m.valor_informado ?? '') })
    setEditId(m.id)
    setModal(true)
  }

  async function excluir(m) {
    if (!confirm('Excluir este movimento?')) return
    await db.movimentos.where('id').equals(m.id).modify({ deleted_at: new Date().toISOString(), synced: 0 })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-gray-700">Movimentos</h2>
        <button onClick={() => { setForm(EMPTY); setEditId(null); setModal(true) }} className="btn-primary text-sm">+ Novo</button>
      </div>

      {/* Filtros */}
      <div className="space-y-2">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {['', 'Receita Fixa', 'Receita Extra', 'Despesa'].map(t => (
            <button key={t} onClick={() => setFiltroTipo(t)}
              className={`shrink-0 text-xs px-3 py-1.5 rounded-full border font-medium transition-colors ${
                filtroTipo === t ? 'bg-primary text-white border-primary' : 'border-gray-200 text-gray-500'}`}>
              {t || 'Todos'}
            </button>
          ))}
        </div>
        {meses.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button onClick={() => setFiltroMes('')}
              className={`shrink-0 text-xs px-3 py-1.5 rounded-full border font-medium transition-colors ${
                !filtroMes ? 'bg-primary text-white border-primary' : 'border-gray-200 text-gray-500'}`}>
              Todos
            </button>
            {meses.map(m => (
              <button key={m} onClick={() => setFiltroMes(m)}
                className={`shrink-0 text-xs px-3 py-1.5 rounded-full border font-medium transition-colors ${
                  filtroMes === m ? 'bg-primary text-white border-primary' : 'border-gray-200 text-gray-500'}`}>
                {mesLabel(m)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Totais */}
      {lista.length > 0 && (
        <div className="flex gap-3">
          <div className="card flex-1 py-2">
            <p className="text-xs text-gray-400">Receitas</p>
            <p className="font-bold text-green-600 text-sm">{fmtMoeda(totalReceitas)}</p>
          </div>
          <div className="card flex-1 py-2">
            <p className="text-xs text-gray-400">Despesas</p>
            <p className="font-bold text-red-500 text-sm">{fmtMoeda(totalDespesas)}</p>
          </div>
          <div className="card flex-1 py-2">
            <p className="text-xs text-gray-400">Saldo</p>
            <p className={`font-bold text-sm ${totalReceitas - totalDespesas >= 0 ? 'text-primary' : 'text-red-600'}`}>
              {fmtMoeda(totalReceitas - totalDespesas)}
            </p>
          </div>
        </div>
      )}

      {/* Lista */}
      <div className="space-y-2">
        {lista.map(m => (
          <div key={m.id} className="card flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center text-2xl shrink-0">
              {TIPO_ICON[m.tipo] ?? '💵'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm truncate">{m.descricao || m.categoria}</p>
              <p className="text-xs text-gray-400">{m.categoria} · {fmtData(m.data)}</p>
            </div>
            <div className="text-right shrink-0">
              <p className={`font-bold text-sm ${TIPO_COLOR[m.tipo]}`}>{fmtMoeda(m.valor_informado)}</p>
              <div className="flex gap-1 mt-1 justify-end">
                <button onClick={() => editar(m)}   className="text-xs text-blue-500 px-2 py-0.5 rounded-lg hover:bg-blue-50">✏️</button>
                <button onClick={() => excluir(m)}  className="text-xs text-red-400  px-2 py-0.5 rounded-lg hover:bg-red-50">🗑️</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {lista.length === 0 && (
        <div className="card text-center py-10 text-gray-400">
          <p className="text-4xl mb-2">💸</p>
          <p className="font-medium">Nenhum movimento encontrado.</p>
        </div>
      )}

      {/* Modal */}
      <Modal open={modal} title={editId ? 'Editar Movimento' : 'Novo Movimento'} onClose={fechar}>
        <div className="space-y-4">
          <div>
            <label className="label">Data *</label>
            <input type="date" value={form.data} onChange={e => campo('data', e.target.value)} className="input" />
          </div>
          <div>
            <label className="label">Tipo *</label>
            <select value={form.tipo} onChange={e => campo('tipo', e.target.value)} className="input">
              {TIPOS.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Categoria</label>
            <select value={form.categoria} onChange={e => campo('categoria', e.target.value)} className="input">
              {CATS.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Descrição</label>
            <input type="text" value={form.descricao} onChange={e => campo('descricao', e.target.value)} className="input" placeholder="Ex: Salário março" />
          </div>
          <div>
            <label className="label">Valor (R$) *</label>
            <input type="number" inputMode="decimal" value={form.valor} onChange={e => campo('valor', e.target.value)} className="input" placeholder="0,00" min="0" step="0.01" />
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={fechar} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-500 font-medium text-sm">Cancelar</button>
            <button onClick={salvar} className="flex-1 btn-primary">Salvar</button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
