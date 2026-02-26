import { NavLink, Outlet } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/', icon: '\uD83D\uDCF7', label: 'Marcar' },
  { to: '/register', icon: '\u2795', label: 'Registrar' },
  { to: '/shifts', icon: '\uD83D\uDD52', label: 'Turnos' },
  { to: '/workers', icon: '\uD83D\uDC65', label: 'Personal' },
  { to: '/history', icon: '\uD83D\uDCCB', label: 'Historial' },
];

export function Layout() {
  return (
    <div className="h-full flex flex-col bg-slate-950">
      <header className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-slate-800/60">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-blue-700 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-lg shadow-blue-500/20">
            K
          </div>
          <div>
            <h1 className="text-lg font-bold text-white leading-none">
              KRONOS{' '}
              <span className="text-blue-400 font-medium">Time</span>
            </h1>
            <p className="text-[10px] text-slate-500 tracking-widest uppercase">
              Control de Asistencia
            </p>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-hidden">
        <Outlet />
      </main>

      <nav className="flex-shrink-0 border-t border-slate-800/60 bg-slate-900" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>
        <div className="flex">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex-1 flex flex-col items-center pt-2 pb-1 text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'text-blue-400 bg-blue-500/10'
                    : 'text-slate-500 active:text-slate-300'
                }`
              }
            >
              <span className="text-xl mb-0.5">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
