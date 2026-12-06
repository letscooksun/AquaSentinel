import { Link } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  Cpu,
  FlaskConical,
  GitBranch,
  Radio,
  ShieldAlert,
  WifiOff,
} from 'lucide-react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useMonitoring } from '../context/MonitoringContext'
import { StatCard } from '../components/StatCard'
import { StatusBadge } from '../components/StatusBadge'
import { EmptyState } from '../components/EmptyState'
import { LoadingState } from '../components/LoadingState'
import {
  formatMetric,
  formatRelativeAge,
  formatShortTime,
  formatTimestamp,
  formatUnitLabel,
} from '../utils/formatters'

export function DashboardPage() {
  const {
    summary,
    sensors,
    pipelines,
    readings,
    alerts,
    activityLog,
    isDemoMode,
    wsStatus,
    loading,
    triggerDemoBatch,
    switchDataSourceMode,
  } = useMonitoring()

  if (loading && sensors.length === 0 && readings.length === 0) {
    return <LoadingState label="Initializing AquaSentinel monitoring overview..." />
  }

  const trendData = [...readings]
    .slice(0, 30)
    .reverse()
    .map((r) => ({
      time: formatShortTime(r.timestamp),
      rms: Number(r.features?.rms ?? 0),
      peak: Number(r.features?.peak_amplitude ?? 0),
      device: r.device_id,
      classification: r.classification,
    }))

  const latest = summary.latestReading

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-slate-100">
            Pipeline Monitoring Overview
          </h1>
          <p className="text-xs text-slate-400">
            Real-time piezoelectric vibration telemetry, baseline deviation status, and anomaly triage.
          </p>
        </div>

        {isDemoMode ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => triggerDemoBatch('normal')}
              className="inline-flex items-center gap-1.5 rounded-md border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-200 hover:bg-sky-500/20 cursor-pointer"
            >
              <FlaskConical className="h-3.5 w-3.5" />
              Simulate Normal (DEMO)
            </button>
            <button
              type="button"
              onClick={() => triggerDemoBatch('suspicious')}
              className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/25 cursor-pointer"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Simulate Anomaly (DEMO)
            </button>
          </div>
        ) : (
          sensors.length === 0 && (
            <button
              type="button"
              onClick={() => switchDataSourceMode('demo')}
              className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-500/20 cursor-pointer"
            >
              <FlaskConical className="h-3.5 w-3.5" />
              Switch to Demo Mode
            </button>
          )
        )}
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <StatCard
          title="Overall Pipeline Condition"
          value={summary.overallCondition}
          badge={<StatusBadge status={summary.overallCondition} />}
          subtitle={
            isDemoMode
              ? 'DEMO DATA — Simulated state'
              : 'Based on latest validated telemetry'
          }
          icon={Radio}
          accent={
            summary.overallCondition === 'SUSPICIOUS'
              ? 'warning'
              : summary.overallCondition === 'NORMAL'
              ? 'good'
              : 'default'
          }
        />

        <StatCard
          title="Connected Sensors"
          value={summary.connectedCount}
          subtitle={`Heartbeat active • ${wsStatus} WS`}
          icon={Cpu}
          accent="cyan"
        />

        <StatCard
          title="Disconnected Sensors"
          value={summary.disconnectedCount}
          subtitle={
            summary.totalSensors === 0
              ? 'No sensors registered'
              : `${summary.totalSensors} registered in active mode`
          }
          icon={WifiOff}
          accent={summary.disconnectedCount > 0 ? 'warning' : 'default'}
        />

        <StatCard
          title="Latest Vibration RMS"
          value={latest ? formatMetric(latest.features?.rms, 4) : '—'}
          badge={isDemoMode && latest ? <StatusBadge status="DEMO" /> : null}
          subtitle={
            latest
              ? `${latest.device_id} • ${formatUnitLabel(latest.signal_unit)}`
              : 'Awaiting sensor batch'
          }
          icon={Activity}
        />

        <StatCard
          title="Active Suspicious Events"
          value={summary.suspiciousCount}
          subtitle={`${summary.uncertainCount} uncertain • ${alerts.length} total alerts`}
          icon={ShieldAlert}
          accent={summary.suspiciousCount > 0 ? 'warning' : 'default'}
        />
      </div>

      {/* Live Trend Chart + Pipeline Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <section className="lg:col-span-2 rounded-lg border border-[#1e2d44] bg-[#0f1724] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-slate-100">
                  Live Vibration Trend (RMS &amp; Peak)
                </h2>
                {isDemoMode && <StatusBadge status="DEMO" />}
              </div>
              <p className="text-xs text-slate-400">
                {latest
                  ? `Unit: ${formatUnitLabel(latest.signal_unit)}`
                  : 'Incoming batch RMS and peak amplitude over time'}
              </p>
            </div>
            <Link
              to="/live"
              className="text-xs font-mono text-cyan-400 hover:text-cyan-300"
            >
              Open Live Monitor →
            </Link>
          </div>

          {trendData.length === 0 ? (
            <EmptyState
              title="No vibration batches recorded yet"
              description={
                isDemoMode
                  ? 'Click "Simulate Normal (DEMO)" or "Simulate Anomaly (DEMO)" to generate a labelled demonstration batch.'
                  : 'Waiting for ESP32 sensor batches via POST /api/readings.'
              }
            />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <CartesianGrid stroke="#1e2d44" strokeDasharray="3 3" />
                  <XAxis
                    dataKey="time"
                    stroke="#64748b"
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                  />
                  <YAxis
                    stroke="#64748b"
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    width={55}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0b111d',
                      borderColor: '#2b3f5e',
                      fontSize: '12px',
                      color: '#e2e8f0',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="rms"
                    name="RMS Amplitude"
                    stroke="#22d3ee"
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="peak"
                    name="Peak Amplitude"
                    stroke="#f59e0b"
                    strokeWidth={1.5}
                    dot={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Pipeline Monitoring Summary */}
        <section className="rounded-lg border border-[#1e2d44] bg-[#0f1724] p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-cyan-400" />
              Pipeline Summary
            </h2>
            <Link
              to="/pipelines"
              className="text-xs font-mono text-cyan-400 hover:text-cyan-300"
            >
              Details →
            </Link>
          </div>

          {pipelines.length === 0 ? (
            <EmptyState
              title="No pipelines configured"
              description="Register a pipeline on the Pipeline Information page to associate sensors."
            />
          ) : (
            <div className="space-y-2.5 overflow-y-auto max-h-64 pr-1">
              {pipelines.map((p) => (
                <div
                  key={p.pipeline_id}
                  className="rounded-md border border-[#1e2d44] bg-[#0b111d] p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-200 truncate">
                      {p.name}
                    </span>
                    <StatusBadge status={p.monitoring_status || 'UNCERTAIN'} />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                    <span>{p.pipeline_id}</span>
                    <span>{p.material}</span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Sensors: <span className="font-mono text-slate-200">{p.sensor_count ?? 0}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recent Alerts + Recent System Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-lg border border-[#1e2d44] bg-[#0f1724] p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-100">
              Recent Alerts (Unconfirmed Anomalies)
            </h2>
            <Link
              to="/alerts"
              className="text-xs font-mono text-cyan-400 hover:text-cyan-300"
            >
              View All →
            </Link>
          </div>

          {alerts.length === 0 ? (
            <EmptyState
              title="No anomaly alerts recorded"
              description="Alerts are created when incoming batches cross configured deviation rules or have insufficient data."
            />
          ) : (
            <div className="space-y-2">
              {alerts.slice(0, 5).map((alert) => (
                <div
                  key={alert.id}
                  className="rounded-md border border-[#1e2d44] bg-[#0b111d] p-3 flex flex-col gap-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-slate-300">
                        #{alert.id} • {alert.device_id}
                      </span>
                      <StatusBadge status={alert.classification} />
                      {alert.data_source === 'demo' && (
                        <StatusBadge status="DEMO" />
                      )}
                    </div>
                    <span className="text-[11px] font-mono text-slate-400">
                      {formatTimestamp(alert.detected_at)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{alert.reason}</p>
                  <div className="text-[11px] text-slate-400">
                    Investigation status:{' '}
                    <span className="font-mono text-slate-200">
                      {alert.investigation_status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-lg border border-[#1e2d44] bg-[#0f1724] p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-100">
              Recent System Activity
            </h2>
            <span className="text-[11px] font-mono text-slate-400">
              Live WebSocket &amp; Sync Log
            </span>
          </div>

          {activityLog.length === 0 && readings.length === 0 ? (
            <EmptyState
              title="No recent activity"
              description="System events and incoming telemetry batches will appear here in real time."
            />
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {(activityLog.length > 0
                ? activityLog
                : readings.slice(0, 8).map((r) => ({
                    id: r.id,
                    timestamp: r.received_at || r.timestamp,
                    label: `Batch received from ${r.device_id}`,
                    detail: `RMS ${formatMetric(r.features?.rms, 4)} • ${r.classification}`,
                    data_source: r.data_source,
                  }))
              ).map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-md border border-[#1e2d44] bg-[#0b111d] px-3 py-2 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-slate-200 truncate">
                        {entry.label}
                      </span>
                      {entry.data_source === 'demo' && (
                        <StatusBadge status="DEMO" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 truncate">
                      {entry.detail}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono text-slate-500 shrink-0">
                    {formatRelativeAge(entry.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
