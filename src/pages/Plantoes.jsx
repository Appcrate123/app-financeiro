import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { v4 as uuid } from 'uuid'
import db from '../db/dexie'
import Modal from '../components/Modal'
import { fmtMoeda, fmtData, mesLabel, mesCompetencia, mesRecebimento, valorPlantao } from '../utils/calculos'

const TURNOS = ['Dia', 'Noite', 'FDS', 'Feriado']

const EMPTY = { data: '', turno: 'Dia', local: '', observacao: '' }

export default function Plantoes() {
  const [modal, setModal] = useState(false)
  const [form,  setForm]  = useState(EMPTY)
  const [editId, setEditId] = useState(null)
  const [filtroMes, setFiltroMes] = useState('')

  const plantoes   = useLiveQuery(() => db.plantoes.filter(p => !p.deleted_at).reverse().sortBy('data'), []) ?? []
  const configRows = useLiveQuery(() => db.config.toArray(), []) ?? []
  const configMap  = Object.fromEntries(configRows.map(r => [r.chave, r.valor]))

  const meses  = [...new Set(plantoes.map(p => p.mes_recebimento).filter(Boolean))].sort().reverse()
  const lista  = filtroMes ? plantoes.filter(p => p.mes_recebimento === filtroMes) : plantoes

  function abrirNovo()    { setForm(EMPTY); setEditId(null); setModal(true) }
  function fechar()       { setModal(false) }
  function campo(k, v)    { setForm(f => ({ ...f, [k]: v })) }

  async function salvar() {
    if (!form.data || !form.turno) return
    const now   = new Date().toISOString()
    const bruto = valorPlantao(form.turno, configMap)
    const row   = {
      id:               editId ?? uuid(),
      data:             form.data,
      turno:            form.turno,
      local:            form.local,
      observacao:       form.observacao,
      valor_bruto:      bruto,
      mes_competencia:  mesCompetencia(form.data),
      mes_recebimento:  mesRecebimento(form.data),
      updated_at:       now,
      deleted_at:       null,
      synced:           0,
    }
    if (editId) {
      await db.plantoes.where('id').equals(editId).modify(row)
    } else {
      await db.plantoes.add(row)
    }
    fechar()
  }

  async function editar(p) {
    setForm({ data: p.data, turno: p.turno, local: p.local ?? '', observacao: p.observacao ?? '' })
    setEditId(p.id)
    setModal(true)
  }

  async function excluir(p) {
    if (!confirm('Excluir este plantão?')) return
    await db.plantoes.where('id').equals(p.id).modify({ deleted_at: new Date().toISOString(), synced: 0 })
  }

  const totalBruto = lista.reduce((s, p) => s + (p.valor_bruto ?? 0), 0)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-gray-700">Plantões</h2>
        <button onClick={abrirNovo} className="btn-primary text-sm">+ Novo</button>
      </div>

      {/* Filtro de mês */}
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

      {/* Total */}
      {lista.length > 0 && (
        <div className="card flex justify-between items-center py-3">
          <span className="text-sm text-gray-500">{lista.length} plantão(ões)</span>
          <span className="font-bold text-primary">{fmtMoeda(totalBruto)}</span>
        </div>
      )}

      {/* Lista */}
      <div className="space-y-2">
        {lista.map(p => (
          <div key={p.id} className="card flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-blue-50 flex flex-col items-center justify-center shrink-0">
              <span className="text-lg leading-none">🏥</span>
              <span className="text-xs font-bold text-primary mt-0.5">{p.turno}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm truncate">{p.local || 'Sem local'}</p>
              <p className="text-xs text-gray-400">{fmtData(p.data)} · Rec: {mesLabel(p.mes_recebimento)}</p>
              {p.observacao && <p className="text-xs text-gray-400 truncate">{p.observacao}</p>}
            </div>
            <div className="text-right shrink-0">
              <p className="font-bold text-primary text-sm">{fmtMoeda(p.valor_bruto)}</p>
              <div className="flex gap-1 mt-1 justify-end">
                <button onClick={() => editar(p)}  className="text-xs text-blue-500 px-2 py-0.5 rounded-lg hover:bg-blue-50">✏️</button>
                <button onClick={() => excluir(p)} className="text-xs text-red-400  px-2 py-0.5 rounded-lg hover:bg-red-50">🗑️</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {lista.length === 0 && (
        <div className="card text-center py-10 text-gray-400">
          <p className="text-4xl mb-2">🏥</p>
          <p className="font-medium">Nenhum plantão cadastrado.</p>
          <p className="text-xs mt-1">Toque em "+ Novo" para registrar.</p>
        </div>
      )}

      {/* Modal */}
      <Modal open={modal} title={editId ? 'Editar Plantão' : 'Novo Plantão'} onClose={fechar}>
        <div className="space-y-4">
          <div>
            <label className="label">Data *</label>
            <input type="date" value={form.data} onChange={e => campo('data', e.target.value)} className="input" />
          </div>
          <div>
            <label className="label">Turno *</label>
            <select value={form.turno} onChange={e => campo('turno', e.target.value)} className="input">
              {TURNOS.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div className="card bg-blue-50 border-blue-100 py-2">
            <p className="text-xs text-blue-600">Valor bruto calculado automaticamente:</p>
            <p className="font-bold text-primary">{fmtMoeda(valorPlantao(form.turno, configMap))}</p>
          </div>
          <div>
            <label className="label">Local</label>
            <input type="text" value={form.local} onChange={e => campo('local', e.target.value)} className="input" placeholder="Ex: Hospital XYZ" />
          </div>
          <div>
            <label className="label">Observação</label>
            <textarea value={form.observacao} onChange={e => campo('observacao', e.target.value)} className="input resize-none" rows={2} placeholder="Opcional…" />
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={fechar}  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-500 font-medium text-sm">Cancelar</button>
            <button onClick={salvar} className="flex-1 btn-primary">Salvar</button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
