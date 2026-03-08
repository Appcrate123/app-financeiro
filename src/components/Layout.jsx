import { NavLink } from 'react-router-dom'
import SyncStatus from './SyncStatus'

const nav = [
  { to: '/',           icon: '📊', label: 'Dashboard'  },
  { to: '/movimentos', icon: '💸', label: 'Movimentos' },
  { to: '/plantoes',   icon: '🏥', label: 'Plantões'   },
  { to: '/cemerge',    icon: '🧾', label: 'Cemerge'    },
  { to: '/config',     icon: '⚙️', label: 'Config'     },
]

export default function Layout({ children }) {
  return (
    <div className="min-h-screen flex flex-col max-w-lg mx-auto">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-primary text-white px-4 py-3 flex items-center justify-between shadow-md">
        <div>
          <h1 className="font-bold text-base leading-tight">💰 Financeiro Pessoal</h1>
          <p className="text-xs text-blue-200">Controle completo</p>
        </div>
        <SyncStatus />
      </header>

      {/* Page content */}
      <main className="flex-1 overflow-y-auto pb-24 px-3 pt-4">
        {children}
      </main>

      {/* Bottom navigation */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg bg-white border-t border-gray-200 z-30 shadow-lg">
        <ul className="flex">
          {nav.map(({ to, icon, label }) => (
            <li key={to} className="flex-1">
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex flex-col items-center py-2 text-xs gap-0.5 transition-colors ${
                    isActive ? 'text-primary font-semibold' : 'text-gray-400'
                  }`
                }
              >
                <span className="text-xl leading-none">{icon}</span>
                <span>{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
