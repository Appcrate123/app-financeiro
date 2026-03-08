import { useLiveQuery } from 'dexie-react-hooks'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import db from '../db/dexie'
import { calcDashboard, fmtMoeda, mesLabel } from '../utils/calculos'

function KpiCard({ label, value, color = 'text-gray-800', sub }) {
  return (
    <div className="card flex-1 min-w-0">
      <p className="text-xs text-gray-400 font-medium mb-1">{label}</p>
      <p className={`text-lg font-bold truncate ${color}`}>{fmtMoeda(value)}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  )
}

const TooltipCustom = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-lg p-3 text-xs">
      <p className="font-bold text-gray-700 mb-1">{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.fill }}>{p.name}: {fmtMoeda(p.value)}</p>
      ))}
    </div>
  )
}

export default function Dashboard() {
  const plantoes   = useLiveQuery(() => db.plantoes.filter(p => !p.deleted_at).toArray(),   []) ?? []
  const movimentos = useLiveQuery(() => db.movimentos.filter(m => !m.deleted_at).toArray(), []) ?? []
  const configRows = useLiveQuery(() => db.config.toArray(), []) ?? []

  const configMap  = Object.fromEntries(configRows.map(r => [r.chave, r.valor]))
  const dados      = calcDashboard(movimentos, plantoes, configMap)

  const totalReceitas = dados.reduce((s, d) => s + d.receitasMov + d.cemerge.liquido, 0)
  const totalDespesas = dados.reduce((s, d) => s + d.despesas, 0)
  const saldoAcum     = dados.reduce((s, d) => s + d.saldoTotal, 0)

  const mesAtual   = dados[dados.length - 1]
  const chartData  = dados.slice(-6).map(d => ({
    name:      mesLabel(d.mes),
    Receitas:  +(d.receitasMov + d.cemerge.liquido).toFixed(2),
    Despesas:  +d.despesas.toFixed(2),
    Saldo:     +d.saldoTotal.toFixed(2),
  }))

  return (
    <div className="space-y-4">
      <h2 className="font-bold text-gray-700">Resumo Geral</h2>

      {/* KPIs */}
      <div className="flex gap-3">
        <KpiCard label="Saldo Acumulado" value={saldoAcum}
          color={saldoAcum >= 0 ? 'text-green-600' : 'text-red-600'} />
      </div>
      <div className="flex gap-3">
        <KpiCard label="Total Receitas"  value={totalReceitas} color="text-green-600" />
        <KpiCard label="Total Despesas"  value={totalDespesas} color="text-red-600" />
      </div>

      {/* Mês atual */}
      {mesAtual && (
        <div className="card">
          <p className="text-xs font-semibold text-gray-400 mb-3 uppercase tracking-wide">
            Mês atual — {mesLabel(mesAtual.mes)}
          </p>
          <div className="grid grid-cols-2 gap-3 text-sm">
            {[
              { l: '💰 Receitas Mov.',    v: mesAtual.receitasMov,        c: 'text-green-600' },
              { l: '💸 Despesas',         v: mesAtual.despesas,           c: 'text-red-600'   },
              { l: '🏥 Cemerge Líquido',  v: mesAtual.cemerge.liquido,    c: 'text-blue-600'  },
              { l: '📈 Saldo do Mês',     v: mesAtual.saldoTotal,
                c: mesAtual.saldoTotal >= 0 ? 'text-green-600' : 'text-red-600' },
            ].map(({ l, v, c }) => (
              <div key={l} className="bg-gray-50 rounded-xl p-3">
                <p className="text-xs text-gray-400">{l}</p>
                <p className={`font-bold text-sm mt-0.5 ${c}`}>{fmtMoeda(v)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Gráfico */}
      {chartData.length > 0 && (
        <div className="card">
          <p className="text-xs font-semibold text-gray-400 mb-3 uppercase tracking-wide">
            Últimos {chartData.length} meses
          </p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 9 }} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
              <Tooltip content={<TooltipCustom />} />
              <Bar dataKey="Receitas" fill="#1C4587" radius={[4,4,0,0]} />
              <Bar dataKey="Despesas" fill="#F4CCCC" radius={[4,4,0,0]} />
              <Bar dataKey="Saldo" radius={[4,4,0,0]}>
                {chartData.map((entry, i) => (
                  <Cell key={i} fill={entry.Saldo >= 0 ? '#D9EAD3' : '#F4CCCC'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="flex gap-4 mt-2 text-xs text-gray-400 justify-center">
            <span><span className="inline-block w-2 h-2 rounded-full bg-primary mr-1" />Receitas</span>
            <span><span className="inline-block w-2 h-2 rounded-full bg-red-200 mr-1" />Despesas</span>
            <span><span className="inline-block w-2 h-2 rounded-full bg-green-200 mr-1" />Saldo</span>
          </div>
        </div>
      )}

      {/* Tabela mensal */}
      {dados.length > 0 && (
        <div className="card overflow-hidden p-0">
          <p className="text-xs font-semibold text-gray-400 px-4 pt-4 pb-2 uppercase tracking-wide">
            Histórico Mensal
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-primary text-white text-center">
                  <th className="py-2 px-3 text-left font-semibold">Mês</th>
                  <th className="py-2 px-3 font-semibold">Receitas</th>
                  <th className="py-2 px-3 font-semibold">Despesas</th>
                  <th className="py-2 px-3 font-semibold">Cemerge</th>
                  <th className="py-2 px-3 font-semibold">Saldo</th>
                </tr>
              </thead>
              <tbody>
                {[...dados].reverse().map((d, i) => (
                  <tr key={d.mes} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="py-2 px-3 font-medium">{mesLabel(d.mes)}</td>
                    <td className="py-2 px-3 text-right text-green-600">{fmtMoeda(d.receitasMov)}</td>
                    <td className="py-2 px-3 text-right text-red-500">{fmtMoeda(d.despesas)}</td>
                    <td className="py-2 px-3 text-right text-blue-600">{fmtMoeda(d.cemerge.liquido)}</td>
                    <td className={`py-2 px-3 text-right font-bold ${d.saldoTotal >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {fmtMoeda(d.saldoTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {dados.length === 0 && (
        <div className="card text-center py-10 text-gray-400">
          <p className="text-4xl mb-2">📭</p>
          <p className="font-medium">Nenhum dado ainda.</p>
          <p className="text-xs mt-1">Cadastre plantões ou movimentos para começar.</p>
        </div>
      )}
    </div>
  )
}
