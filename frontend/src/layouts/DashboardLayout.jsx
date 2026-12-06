import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  Cpu,
  GitBranch,
  LayoutDashboard,
  Menu,
  Radio,
  RefreshCw,
  Settings,
  Sliders,
  X,
} from 'lucide-react'
import { useMonitoring } from '../context/MonitoringContext'
import { StatusBadge } from '../components/StatusBadge'
import { DataStateBanner } from '../components/DataStateBanner'
import { formatShortTime } from '../utils/formatters'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/live', label: 'Live Monitoring', icon: Activity },
  { to: '/alerts', label: 'Leak Alerts', icon: AlertTriangle },
  { to: '/sensors', label: 'Sensor Management', icon: Cpu },
  { to: '/analysis', label: 'Signal Analysis', icon: Sliders },
  { to: '/pipelines', label: 'Pipeline Info', icon: GitBranch },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export function DashboardLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const {
    summary,
    isDemoMode,
    wsStatus,
    lastSyncAt,
    refreshAll,
    health,
  } = useMonitoring()

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#0b111d] border-r border-[#1e2d44]">
      <div>
        <div className="flex items-center justify-between px-4 py-4 border-b border-[#1e2d44]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-cyan-500/40 bg-cyan-500/10 text-cyan-400">
              <Radio className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-semibold tracking-tight text-slate-100">
                AquaSentinel
              </div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Acoustic Telemetry
              </div>
            </div>
          </div>
          <button
            type="button"
            className="lg:hidden rounded p-1 text-slate-400 hover:bg-[#152033] hover:text-slate-200 cursor-pointer"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="p-3 space-y-1" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const alertBadge =
              item.to === '/alerts' && summary.activeAlertCount > 0
                ? summary.activeAlertCount
                : null
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-cyan-500/12 text-cyan-300 border border-cyan-500/30'
                      : 'text-slate-400 hover:bg-[#152033] hover:text-slate-200 border border-transparent'
                  }`
                }
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {alertBadge !== null && (
                  <span className="rounded bg-amber-500/20 border border-amber-500/40 px-1.5 py-0.5 text-[10px] font-mono text-amber-300 tabular-nums">
                    {alertBadge}
                  </span>
                )}
              </NavLink>
            )
          })}
        </nav>
      </div>

      <div className="border-t border-[#1e2d44] p-4 space-y-2.5 text-[11px]">
        <div className="flex items-center justify-between">
          <span className="text-slate-400">Data Source</span>
          {isDemoMode ? (
            <StatusBadge status="DEMO" label="DEMO DATA" />
          ) : (
            <span className="font-mono text-cyan-300">ESP32 REST</span>
          )}
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">WebSocket</span>
          <span
            className={`font-mono ${
              wsStatus === 'connected' ? 'text-emerald-400' : 'text-amber-400'
            }`}
          >
            {wsStatus.toUpperCase()}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">Backend DB</span>
          <span className="font-mono text-slate-300">
            {health?.database_dialect || '—'}
          </span>
        </div>
        <div className="pt-1 text-[10px] text-slate-500 leading-snug">
          Vibration anomalies require independent field inspection before confirming any leak.
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#090e17] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-64 max-w-full h-full z-10">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 border-b border-[#1e2d44] bg-[#090e17]/95 backdrop-blur px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-md border border-[#1e2d44] bg-[#0f1724] p-1.5 text-slate-300 hover:bg-[#152033] cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
                Pipeline Condition:
              </span>
              <StatusBadge status={summary.overallCondition} size="lg" />
              {isDemoMode && <StatusBadge status="DEMO" size="lg" />}
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <div className="hidden sm:flex items-center gap-2 font-mono text-slate-400">
              <span>Sensors:</span>
              <span className="text-emerald-400 tabular-nums">
                {summary.connectedCount} online
              </span>
              <span>/</span>
              <span className="text-slate-300 tabular-nums">
                {summary.totalSensors} total
              </span>
            </div>
            <span className="hidden md:inline text-slate-600">|</span>
            <span className="hidden md:inline font-mono text-[11px] text-slate-400 tabular-nums">
              Sync: {formatShortTime(lastSyncAt)}
            </span>
            <button
              type="button"
              onClick={() => refreshAll()}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#243652] bg-[#0f1724] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-[#152033] cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5 text-cyan-400" />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          <DataStateBanner />
          <Outlet />
        </main>
      </div>
    </div>
  )
}
