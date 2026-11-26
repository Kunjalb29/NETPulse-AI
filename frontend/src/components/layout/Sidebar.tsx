import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Network, Server, Activity, AlertTriangle,
  Bell, BarChart3, Database, Settings, HelpCircle, LogOut, Radio, Zap
} from 'lucide-react'
import { useAuthStore } from '@/store/auth'
import { toast } from 'sonner'

const navItems = [
  { to: '/overview', icon: LayoutDashboard, label: 'Overview' },
  { to: '/monitoring', icon: Network, label: 'Network Monitoring' },
  { to: '/devices', icon: Server, label: 'Devices' },
  { to: '/metrics', icon: Activity, label: 'Live Metrics' },
  { to: '/faults', icon: AlertTriangle, label: 'Fault Detection' },
  { to: '/incidents', icon: Bell, label: 'Incidents & Alerts' },
  { to: '/analytics', icon: BarChart3, label: 'Analytics & Reports' },
  { to: '/collection', icon: Database, label: 'Data Collection' },
  { to: '/settings', icon: Settings, label: 'Settings' },
]

export function Sidebar() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    toast.success('Logged out successfully')
    navigate('/login')
  }

  return (
    <aside className="w-64 flex-shrink-0 flex flex-col h-full bg-[hsl(220,30%,10%)] border-r border-[hsl(220,30%,18%)]">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-[hsl(220,30%,18%)]">
        <div className="w-9 h-9 bg-netblue-600 rounded-lg flex items-center justify-center shadow-lg">
          <Radio className="w-5 h-5 text-white" />
        </div>
        <div>
          <div className="text-white font-bold text-base leading-tight tracking-tight">NetPulse AI</div>
          <div className="text-[11px] text-netcyan-400 font-medium tracking-wide uppercase">Network Intelligence</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        <div className="text-[10px] font-semibold text-[hsl(220,15%,45%)] uppercase tracking-widest px-3 pb-2 pt-1">
          Main Navigation
        </div>
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `sidebar-nav-item ${isActive ? 'active' : ''}`
            }
          >
            <Icon className="w-4 h-4 flex-shrink-0" />
            <span className="truncate">{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Bottom */}
      <div className="px-3 pb-4 border-t border-[hsl(220,30%,18%)] pt-3 space-y-0.5">
        <button className="sidebar-nav-item w-full text-left" onClick={() => window.open('/api/docs', '_blank')}>
          <HelpCircle className="w-4 h-4" />
          <span>Help & API Docs</span>
        </button>

        <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg">
          <div className="w-7 h-7 bg-netblue-700 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
            {user?.username?.[0]?.toUpperCase() ?? 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-[hsl(210,20%,85%)] truncate">{user?.full_name ?? user?.username}</div>
            <div className="text-[11px] text-[hsl(220,15%,45%)] capitalize">{user?.role?.name}</div>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="sidebar-nav-item w-full text-left text-red-400 hover:text-red-300 hover:bg-red-900/20"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  )
}
