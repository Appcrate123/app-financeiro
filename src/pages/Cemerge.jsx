import { useLiveQuery } from 'dexie-react-hooks'
import db from '../db/dexie'
import { fmtMoeda, mesLabel, agruparPlantoesPorMes, calcCemerge } from '../utils/calculos'

function Faixa({ base }) {
  if (base > 4664.68) return <span className="badge-red">27,5%</span>
  if (base > 3751.05) return <span className="badge-red">22,5%</span>
  if (base > 2826.65) return <span className="badge-blue">15%</span>
  if (base > 2259.20) return <span className="badge-blue">7,5%</span>
  return <span className="badge-green">Isento</span>
}

export default function Cemerge() {
  const plantoes   = useLiveQuery(() => db.plantoes.filter(p => !p.deleted_at).toArray(),  []) ?? []
  const configRows = useLiveQuery(() => db.config.toArray(), []) ?? []
  const configMap  = Object.fromEntries(configRows.map(r => [r.chave, r.valor]))
  const taxa       = configMap?.taxa_cemerge ?? 0.1165

  const porMes = agruparPlantoesPorMes(plantoes)
  const meses  = Object.keys(porMes).sort().reverse()

  const totalLiquido = meses.reduce((s, m) => s + calcCemerge(porMes[m], taxa).liquido, 0)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-gray-700">Cemerge / IRRF</h2>
      </div>

      {/* Legenda IRRF */}
      <div className="card bg-blue-50 border-blue-100 p-3 space-y-1">
        <p className="text-xs font-bold text-blue-700 mb-2">Tabela IRRF 2025</p>
        {[
          ['Até R$ 2.259,20',           'Isento'],
          ['R$ 2.259,21 – R$ 2.826,65', '7,5% − R$ 169,44'],
          ['R$ 2.826,66 – R$ 3.751,05', '15% − R$ 381,44'],
          ['R$ 3.751,06 – R$ 4.664,68', '22,5% − R$ 662,77'],
          ['Acima de R$ 4.664,68',      '27,5% − R$ 896,00'],
        ].map(([f, a]) => (
          <div key={f} className="flex justify-between text-xs">
            <span className="text-gray-600">{f}</span>
            <span className="font-semibold text-blue-700">{a}</span>
          </div>
        ))}
        <p className="text-xs text-gray-500 mt-2 pt-2 border-t border-blue-200">
          Taxa Cemerge atual: <strong>{(taxa * 100).toFixed(2)}%</strong>
        </p>
      </div>

      {/* Total */}
      {meses.length > 0 && (
        <div className="card flex justify-between items-center py-3">
          <span className="text-sm text-gray-500">Total líquido acumulado</span>
          <span className="font-bold text-primary">{fmtMoeda(totalLiquido)}</span>
        </div>
      )}

      {/* Cards por mês */}
      <div className="space-y-3">
        {meses.map(mes => {
          const cem = calcCemerge(porMes[mes], taxa)
          return (
            <div key={mes} className="card space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-gray-800">{mesLabel(mes)}</p>
                  <p className="text-xs text-gray-400">{porMes[mes].length} plantão(ões)</p>
                </div>
                <Faixa base={cem.base} />
              </div>

              <div className="grid grid-cols-2 gap-2 text-sm">
                {[
                  { l: 'Bruto',       v: cem.bruto,   c: 'text-gray-700' },
                  { l: 'Taxa Cemerge', v: cem.taxa,   c: 'text-orange-500' },
                  { l: 'Base IRRF',   v: cem.base,    c: 'text-gray-700' },
                  { l: 'IRRF',        v: cem.irrf,    c: 'text-red-500' },
                ].map(({ l, v, c }) => (
                  <div key={l} className="bg-gray-50 rounded-xl p-2.5">
                    <p className="text-xs text-gray-400">{l}</p>
                    <p className={`font-semibold text-sm ${c}`}>{fmtMoeda(v)}</p>
                  </div>
                ))}
              </div>

              <div className="bg-primary/5 rounded-xl p-3 flex justify-between items-center border border-primary/10">
                <span className="text-sm font-semibold text-primary">💰 Líquido</span>
                <span className="text-base font-bold text-primary">{fmtMoeda(cem.liquido)}</span>
              </div>

              {/* Mini-lista de plantões do mês */}
              <div className="space-y-1">
                {porMes[mes].map(p => (
                  <div key={p.id} className="flex justify-between text-xs text-gray-500 px-1">
                    <span>{p.data?.split('T')[0].split('-').reverse().join('/')} · {p.turno}</span>
                    <span className="font-medium">{fmtMoeda(p.valor_bruto)}</span>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {meses.length === 0 && (
        <div className="card text-center py-10 text-gray-400">
          <p className="text-4xl mb-2">🧾</p>
          <p className="font-medium">Nenhum plantão registrado ainda.</p>
          <p className="text-xs mt-1">Cadastre plantões para ver os cálculos de IRRF.</p>
        </div>
      )}
    </div>
  )
}
