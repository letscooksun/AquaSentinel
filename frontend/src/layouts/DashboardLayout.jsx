import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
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
  { to: '/live', label: 'Live', icon: Activity },
  { to: '/alerts', label: 'Alerts', icon: AlertTriangle },
  { to: '/sensors', label: 'Sensors', icon: Cpu },
  { to: '/analysis', label: 'Analysis', icon: Sliders },
  { to: '/pipelines', label: 'Pipelines', icon: GitBranch },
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

  return (
    <div className="min-h-screen bg-pg-dots text-[#1E293B] flex flex-col">
      {/* Top Playful Geometric Navigation Header */}
      <header className="sticky top-0 z-40 h-20 bg-[#FFFDF5]/95 border-b-2 border-[#1E293B] px-4 sm:px-6 flex items-center justify-between gap-3">
        {/* Left: Brand Logo */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="xl:hidden pg-btn-secondary p-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" strokeWidth={2.5} />
            ) : (
              <Menu className="h-5 w-5" strokeWidth={2.5} />
            )}
          </button>

          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="relative flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#1E293B] bg-[#8B5CF6] text-white shadow-[3px_3px_0px_#1E293B] transition-transform group-hover:rotate-[-6deg]">
              <Radio className="h-5 w-5" strokeWidth={2.5} />
              <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-[#1E293B] bg-[#FBBF24]" />
            </div>
            <div className="leading-none">
              <div className="font-display text-xl font-extrabold tracking-tight text-[#1E293B]">
                AquaSentinel
              </div>
              <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#64748B]">
                Pipeline Telemetry
              </div>
            </div>
          </Link>
        </div>

        {/* Center: Pill Navigation Links */}
        <nav
          className="hidden xl:flex items-center gap-1.5"
          aria-label="Primary Navigation"
        >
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
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-full border-2 px-3.5 py-1.5 text-xs font-bold transition-all ${
                    isActive
                      ? 'border-[#1E293B] bg-[#8B5CF6] text-white shadow-[3px_3px_0px_#1E293B]'
                      : 'border-transparent text-[#1E293B] hover:border-[#1E293B] hover:bg-[#FBBF24]/40'
                  }`
                }
              >
                <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
                <span>{item.label}</span>
                {alertBadge !== null && (
                  <span className="ml-0.5 rounded-full border-2 border-[#1E293B] bg-[#F472B6] px-1.5 py-0 text-[10px] font-mono font-bold text-white tabular-nums">
                    {alertBadge}
                  </span>
                )}
              </NavLink>
            )
          })}
        </nav>

        {/* Right: Status + Candy Sync Button */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden md:flex items-center gap-2 rounded-full border-2 border-[#1E293B] bg-white px-3 py-1.5 text-xs shadow-[3px_3px_0px_#E2E8F0]">
            <span className="font-mono font-bold uppercase text-[#64748B]">
              State:
            </span>
            <StatusBadge status={summary.overallCondition} />
            {isDemoMode && <StatusBadge status="DEMO" />}
          </div>

          <span className="hidden lg:inline font-mono text-[11px] font-bold text-[#64748B] tabular-nums">
            {formatShortTime(lastSyncAt)}
          </span>

          <button
            type="button"
            onClick={() => refreshAll()}
            className="pg-btn-candy inline-flex items-center gap-2 pl-4 pr-2 py-1.5 text-xs min-h-[44px] cursor-pointer"
          >
            <span className="hidden sm:inline">Sync</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#1E293B] bg-white text-[#1E293B]">
              <RefreshCw className="h-3.5 w-3.5" strokeWidth={2.5} />
            </span>
          </button>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="xl:hidden border-b-2 border-[#1E293B] bg-white px-4 py-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b-2 border-[#E2E8F0]">
            <StatusBadge status={summary.overallCondition} size="lg" />
            <div className="text-xs font-mono font-bold text-[#64748B]">
              {summary.connectedCount}/{summary.totalSensors} online • WS:{' '}
              {wsStatus.toUpperCase()}
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2 rounded-full border-2 border-[#1E293B] px-3 py-2.5 min-h-[48px] text-xs font-bold ${
                      isActive
                        ? 'bg-[#8B5CF6] text-white shadow-[2px_2px_0px_#1E293B]'
                        : 'bg-[#FFFDF5] text-[#1E293B]'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={2.5} />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <DataStateBanner />
        <Outlet />
      </main>

      {/* Playful Geometric Footer */}
      <footer className="mt-12 bg-white border-t-2 border-[#1E293B]">
        {/* Decorative SVG Squiggle Divider */}
        <div className="w-full overflow-hidden border-b-2 border-[#E2E8F0] bg-[#FFFDF5] py-1.5">
          <svg
            className="w-full h-3 text-[#8B5CF6]"
            viewBox="0 0 1200 16"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M0 8 Q 30 0, 60 8 T 120 8 T 180 8 T 240 8 T 300 8 T 360 8 T 420 8 T 480 8 T 540 8 T 600 8 T 660 8 T 720 8 T 780 8 T 840 8 T 900 8 T 960 8 T 1020 8 T 1080 8 T 1140 8 T 1200 8"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-xs">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#1E293B] bg-[#8B5CF6] text-white">
                <Radio className="h-4 w-4" strokeWidth={2.5} />
              </div>
              <span className="font-display text-base font-extrabold text-[#1E293B]">
                AquaSentinel
              </span>
            </div>
            <p className="text-[#64748B] leading-relaxed">
              Piezoelectric vibration monitoring and explainable FFT anomaly detection for underground water pipelines.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="font-display text-sm font-bold text-[#1E293B] uppercase tracking-wider">
              Telemetry Views
            </h3>
            <ul className="space-y-1.5 text-[#64748B] font-medium">
              <li>
                <Link to="/live" className="hover:text-[#8B5CF6]">
                  Live Monitoring
                </Link>
              </li>
              <li>
                <Link to="/analysis" className="hover:text-[#8B5CF6]">
                  Signal &amp; FFT Analysis
                </Link>
              </li>
              <li>
                <Link to="/alerts" className="hover:text-[#8B5CF6]">
                  Anomaly Investigation Alerts
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="font-display text-sm font-bold text-[#1E293B] uppercase tracking-wider">
              Infrastructure
            </h3>
            <ul className="space-y-1.5 text-[#64748B] font-medium">
              <li>
                <Link to="/sensors" className="hover:text-[#8B5CF6]">
                  ESP32 Sensor Registry
                </Link>
              </li>
              <li>
                <Link to="/pipelines" className="hover:text-[#8B5CF6]">
                  Pipeline Specifications
                </Link>
              </li>
              <li>
                <Link to="/settings" className="hover:text-[#8B5CF6]">
                  Thresholds &amp; Mode Control
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="font-display text-sm font-bold text-[#1E293B] uppercase tracking-wider">
              Runtime Status
            </h3>
            <div className="flex items-center gap-2">
              <Link
                to="/live"
                className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#1E293B] bg-[#8B5CF6] text-white shadow-[2px_2px_0px_#1E293B] hover:-translate-y-0.5 transition-transform"
                title="Live Monitoring"
              >
                <Activity className="h-4 w-4" strokeWidth={2.5} />
              </Link>
              <Link
                to="/sensors"
                className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#1E293B] bg-[#F472B6] text-white shadow-[2px_2px_0px_#1E293B] hover:-translate-y-0.5 transition-transform"
                title="Sensor Management"
              >
                <Cpu className="h-4 w-4" strokeWidth={2.5} />
              </Link>
              <Link
                to="/settings"
                className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#1E293B] bg-[#34D399] text-[#1E293B] shadow-[2px_2px_0px_#1E293B] hover:-translate-y-0.5 transition-transform"
                title="Settings"
              >
                <Settings className="h-4 w-4" strokeWidth={2.5} />
              </Link>
            </div>
            <p className="text-[11px] font-mono text-[#64748B]">
              DB: {health?.database_dialect || '—'} • WS: {wsStatus.toUpperCase()} • Mode:{' '}
              {isDemoMode ? 'DEMO' : 'HARDWARE'}
            </p>
          </div>
        </div>

        <div className="border-t-2 border-[#E2E8F0] bg-[#F1F5F9] px-4 py-3 text-center text-[11px] font-mono font-bold text-[#64748B]">
          Engineering Rule: Vibration anomalies indicate suspicious signal deviation requiring field verification — never a confirmed leak without inspection.
        </div>
      </footer>
    </div>
  )
}
