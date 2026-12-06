import { Link } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Check,
  Cpu,
  FlaskConical,
  GitBranch,
  Radio,
  ShieldAlert,
  WifiOff,
  X as XIcon,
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

  const marqueeItems = [
    'ESP32 PIEZO REST',
    'HANN WINDOW FFT',
    'BASELINE Z-SCORE',
    'WEBSOCKET STREAM',
    ...pipelines.map((p) => `${p.pipeline_id} (${p.material})`),
    ...sensors.map(
      (s) => `${s.device_id} • ${s.is_online ? 'ONLINE' : 'OFFLINE'}`
    ),
  ]

  return (
    <div className="space-y-12">
      {/* Hero Section: Text Left (yellow circle behind) + Blob-Framed Telemetry Right (dot pattern behind) */}
      <section className="relative py-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Column with decorative yellow circle behind */}
          <div className="relative lg:col-span-6 space-y-5">
            <div
              className="hidden md:block absolute -top-8 -left-10 h-64 w-64 rounded-full bg-[#FBBF24]/50 border-2 border-[#1E293B] -z-10"
              aria-hidden="true"
            />
            <svg
              className="hidden md:block absolute -bottom-6 right-8 h-10 w-10 text-[#F472B6] -z-10"
              viewBox="0 0 40 40"
              aria-hidden="true"
            >
              <polygon
                points="20,4 36,34 4,34"
                fill="currentColor"
                stroke="#1E293B"
                strokeWidth="2.5"
              />
            </svg>

            <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#1E293B] bg-white px-3.5 py-1 text-xs font-mono font-bold text-[#1E293B] shadow-[3px_3px_0px_#1E293B]">
              <span className="h-2.5 w-2.5 rounded-full border border-[#1E293B] bg-[#34D399]" />
              <span>
                {isDemoMode
                  ? 'DEMO STREAM ACTIVE • SIMULATED DATA'
                  : 'ESP32 REST + WEBSOCKET TELEMETRY'}
              </span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-[#1E293B] leading-[1.05]">
              Pipeline{' '}
              <span className="inline-block rounded-2xl border-2 border-[#1E293B] bg-[#F472B6] px-3 py-0.5 text-white shadow-[4px_4px_0px_#1E293B]">
                Vibration
              </span>{' '}
              &amp; Anomaly Telemetry
            </h1>

            <p className="text-sm font-medium text-[#64748B] max-w-xl leading-relaxed">
              AquaSentinel ingests piezoelectric vibration batches from ESP32 nodes, runs windowed FFT &amp; baseline comparisons, and flags{' '}
              <span className="font-bold text-[#1E293B]">SUSPICIOUS</span> or{' '}
              <span className="font-bold text-[#1E293B]">UNCERTAIN</span> patterns for independent field verification.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/live"
                className="pg-btn-candy inline-flex items-center gap-2.5 pl-5 pr-2 py-2 text-xs min-h-[48px]"
              >
                <span>Open Live Monitor</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#1E293B] bg-white text-[#1E293B]">
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.5} />
                </span>
              </Link>

              {isDemoMode ? (
                <>
                  <button
                    type="button"
                    onClick={() => triggerDemoBatch('normal')}
                    className="pg-btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs min-h-[48px] cursor-pointer"
                  >
                    <FlaskConical className="h-4 w-4" strokeWidth={2.5} />
                    Simulate Normal (DEMO)
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerDemoBatch('suspicious')}
                    className="pg-btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs min-h-[48px] cursor-pointer"
                  >
                    <AlertTriangle className="h-4 w-4" strokeWidth={2.5} />
                    Simulate Anomaly (DEMO)
                  </button>
                </>
              ) : (
                sensors.length === 0 && (
                  <button
                    type="button"
                    onClick={() => switchDataSourceMode('demo')}
                    className="pg-btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs min-h-[48px] cursor-pointer"
                  >
                    <FlaskConical className="h-4 w-4" strokeWidth={2.5} />
                    Switch to Demo Mode
                  </button>
                )
              )}
            </div>
          </div>

          {/* Right Column: Dotted pattern behind Blob-Framed Telemetry Panel */}
          <div className="relative lg:col-span-6">
            <div
              className="hidden md:block absolute -inset-4 rounded-3xl bg-pg-dots-subtle -z-10"
              aria-hidden="true"
            />
            <div className="rounded-t-3xl rounded-br-3xl rounded-bl-none border-2 border-[#1E293B] bg-white p-5 shadow-[8px_8px_0px_#F472B6] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-[#E2E8F0]">
                <div>
                  <h2 className="font-display text-lg font-extrabold text-[#1E293B]">
                    Live Vibration Trend (RMS &amp; Peak)
                  </h2>
                  <p className="text-[11px] font-mono text-[#64748B]">
                    {latest
                      ? `Unit: ${formatUnitLabel(latest.signal_unit)}`
                      : 'Awaiting sensor batch'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <StatusBadge status={summary.overallCondition} />
                  {isDemoMode && <StatusBadge status="DEMO" />}
                </div>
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
                <div className="h-60 w-full rounded-xl border-2 border-[#E2E8F0] bg-[#FFFDF5] p-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trendData}>
                      <CartesianGrid
                        stroke="#CBD5E1"
                        strokeDasharray="4 4"
                      />
                      <XAxis
                        dataKey="time"
                        stroke="#64748B"
                        tick={{ fontSize: 10, fill: '#1E293B', fontWeight: 600 }}
                      />
                      <YAxis
                        stroke="#64748B"
                        tick={{ fontSize: 10, fill: '#1E293B', fontWeight: 600 }}
                        width={48}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#FFFFFF',
                          border: '2px solid #1E293B',
                          borderRadius: '12px',
                          boxShadow: '4px 4px 0px #1E293B',
                          fontSize: '12px',
                          color: '#1E293B',
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="rms"
                        name="RMS Amplitude"
                        stroke="#8B5CF6"
                        strokeWidth={3}
                        dot={false}
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="peak"
                        name="Peak Amplitude"
                        stroke="#F472B6"
                        strokeWidth={2}
                        dot={false}
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}

              <div className="flex items-center justify-between text-xs font-bold">
                <span className="inline-flex items-center gap-1.5 text-[#64748B] font-mono">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#34D399] border border-[#1E293B]" />
                  WS: {wsStatus.toUpperCase()}
                </span>
                <Link
                  to="/analysis"
                  className="text-[#8B5CF6] hover:underline font-display"
                >
                  Open FFT Analysis →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Playful Infinite Marquee */}
      <section className="rounded-full border-2 border-[#1E293B] bg-[#1E293B] py-3 overflow-hidden pg-pop-shadow">
        <div className="animate-pg-marquee flex items-center gap-8 whitespace-nowrap px-4">
          {[...marqueeItems, ...marqueeItems].map((item, idx) => (
            <span
              key={`${item}-${idx}`}
              className="inline-flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-white"
            >
              <span className="h-2 w-2 rounded-full bg-[#FBBF24]" />
              {item}
            </span>
          ))}
        </div>
      </section>

      {/* KPI Sticker Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-5">
        <StatCard
          title="Pipeline Condition"
          value={summary.overallCondition}
          badge={<StatusBadge status={summary.overallCondition} />}
          subtitle={
            isDemoMode
              ? 'DEMO DATA — Simulated state'
              : 'Based on latest validated telemetry'
          }
          icon={Radio}
          accent={summary.overallCondition === 'SUSPICIOUS' ? 'warning' : 'cyan'}
        />

        <StatCard
          title="Connected Sensors"
          value={summary.connectedCount}
          subtitle={`Heartbeat active • ${wsStatus} WS`}
          icon={Cpu}
          accent="good"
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
          accent="cyan"
        />

        <StatCard
          title="Suspicious Events"
          value={summary.suspiciousCount}
          subtitle={`${summary.uncertainCount} uncertain • ${alerts.length} total alerts`}
          icon={ShieldAlert}
          accent={summary.suspiciousCount > 0 ? 'warning' : 'default'}
        />
      </section>

      {/* Features: 3-Column Grid with Dashed SVG Background Connector & Alternating Header Colors */}
      <section className="relative space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1E293B]">
              Explainable Signal Processing
            </h2>
            <p className="text-xs font-medium text-[#64748B]">
              Three deterministic stages from raw ESP32 piezoelectric samples to verified operator triage.
            </p>
          </div>
        </div>

        <div className="relative grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Dashed SVG line connecting the 3 feature cards */}
          <svg
            className="hidden md:block absolute top-14 left-12 right-12 h-8 w-[calc(100%-6rem)] -z-10 text-[#CBD5E1]"
            viewBox="0 0 800 32"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M0 16 Q 200 2, 400 16 T 800 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeDasharray="8 8"
            />
          </svg>

          <div className="pg-sticker-card overflow-hidden">
            <div className="bg-[#8B5CF6] border-b-2 border-[#1E293B] px-5 py-3 flex items-center justify-between text-white">
              <span className="font-display text-base font-extrabold">
                01. ESP32 Ingestion
              </span>
              <span className="rounded-full border-2 border-[#1E293B] bg-white px-2.5 py-0.5 text-[10px] font-mono font-bold text-[#1E293B]">
                REST API
              </span>
            </div>
            <div className="p-5 text-xs font-medium text-[#64748B] leading-relaxed">
              Validates sample arrays, sampling rates, duplicate timestamps, and preserves raw ADC counts without assuming calibrated physical units.
            </div>
          </div>

          <div className="pg-sticker-featured overflow-hidden">
            <div className="bg-[#F472B6] border-b-2 border-[#1E293B] px-5 py-3 flex items-center justify-between text-white">
              <span className="font-display text-base font-extrabold">
                02. Filter &amp; FFT
              </span>
              <span className="rounded-full border-2 border-[#1E293B] bg-white px-2.5 py-0.5 text-[10px] font-mono font-bold text-[#1E293B]">
                NUMPY / SCIPY
              </span>
            </div>
            <div className="p-5 text-xs font-medium text-[#64748B] leading-relaxed">
              Applies DC removal, optional Butterworth high-pass filtering, RMS/peak extraction, and Hann-windowed FFT spectral decomposition.
            </div>
          </div>

          <div className="pg-sticker-card overflow-hidden">
            <div className="bg-[#FBBF24] border-b-2 border-[#1E293B] px-5 py-3 flex items-center justify-between text-[#1E293B]">
              <span className="font-display text-base font-extrabold">
                03. Baseline &amp; Triage
              </span>
              <span className="rounded-full border-2 border-[#1E293B] bg-white px-2.5 py-0.5 text-[10px] font-mono font-bold text-[#1E293B]">
                WEBSOCKET
              </span>
            </div>
            <div className="p-5 text-xs font-medium text-[#64748B] leading-relaxed">
              Compares against device baselines to emit NORMAL, SUSPICIOUS, or UNCERTAIN states and broadcasts updates live to the dashboard.
            </div>
          </div>
        </div>
      </section>

      {/* Engineering Guardrails: Problem vs Solution Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border-2 border-dashed border-[#CBD5E1] bg-[#F1F5F9] p-6 space-y-3">
          <span className="inline-block rounded-full border-2 border-[#1E293B] bg-white px-3 py-0.5 text-[11px] font-mono font-bold text-[#1E293B]">
            AVOIDED PITFALLS
          </span>
          <h3 className="font-display text-xl font-extrabold text-[#1E293B]">
            What AquaSentinel Never Assumes
          </h3>
          <ul className="space-y-2.5 text-xs font-medium text-[#1E293B]">
            <li className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#1E293B] bg-[#F472B6] text-white shrink-0">
                <XIcon className="h-3.5 w-3.5" strokeWidth={2.5} />
              </span>
              <span>Never claims a confirmed water leak from vibration alone</span>
            </li>
            <li className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#1E293B] bg-[#F472B6] text-white shrink-0">
                <XIcon className="h-3.5 w-3.5" strokeWidth={2.5} />
              </span>
              <span>Never labels raw ADC counts as mm/s unless calibrated</span>
            </li>
            <li className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#1E293B] bg-[#F472B6] text-white shrink-0">
                <XIcon className="h-3.5 w-3.5" strokeWidth={2.5} />
              </span>
              <span>Never mixes DEMO DATA streams with real ESP32 telemetry</span>
            </li>
          </ul>
        </div>

        <div className="pg-sticker-card p-6 space-y-3">
          <span className="inline-block rounded-full border-2 border-[#1E293B] bg-[#34D399] px-3 py-0.5 text-[11px] font-mono font-bold text-[#1E293B]">
            VERIFIED WORKFLOW
          </span>
          <h3 className="font-display text-xl font-extrabold text-[#1E293B]">
            Built-In Engineering Guarantees
          </h3>
          <ul className="space-y-2.5 text-xs font-medium text-[#1E293B]">
            <li className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#1E293B] bg-[#34D399] text-[#1E293B] shrink-0">
                <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
              </span>
              <span>Distinguishes NORMAL, SUSPICIOUS, and UNCERTAIN reliably</span>
            </li>
            <li className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#1E293B] bg-[#34D399] text-[#1E293B] shrink-0">
                <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
              </span>
              <span>Stores raw sample waveforms alongside FFT &amp; Z-score ratios</span>
            </li>
            <li className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#1E293B] bg-[#34D399] text-[#1E293B] shrink-0">
                <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
              </span>
              <span>Computes device online status from backend heartbeat timeout</span>
            </li>
          </ul>
        </div>
      </section>

      {/* Recent Alerts (Speech Bubble Cards) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-[#1E293B]">
              Recent Anomaly Alerts
            </h2>
            <p className="text-xs font-medium text-[#64748B]">
              Suspicious and uncertain vibration events awaiting field verification.
            </p>
          </div>
          <Link
            to="/alerts"
            className="pg-btn-secondary px-4 py-2 text-xs min-h-[40px] inline-flex items-center"
          >
            View All Alerts →
          </Link>
        </div>

        {alerts.length === 0 ? (
          <EmptyState
            title="No anomaly alerts recorded"
            description="Alerts are created when incoming batches cross configured deviation rules or have insufficient data."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {alerts.slice(0, 3).map((alert) => (
              <div
                key={alert.id}
                className="pg-bubble-card border-2 border-[#1E293B] bg-white p-4 shadow-[6px_6px_0px_#E2E8F0] flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-mono text-xs font-bold text-[#1E293B]">
                      ALERT-{alert.id} • {alert.device_id}
                    </span>
                    <StatusBadge status={alert.classification} />
                  </div>
                  <p className="text-xs font-medium text-[#1E293B]">
                    {alert.reason}
                  </p>
                </div>

                <div className="pt-2 border-t-2 border-[#E2E8F0] flex items-center justify-between text-[11px] font-mono">
                  <span className="font-bold text-[#8B5CF6]">
                    {alert.investigation_status}
                  </span>
                  <span className="text-[#64748B]">
                    {formatTimestamp(alert.detected_at)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Pipeline Summary & System Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="pg-sticker-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-extrabold text-[#1E293B] flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#1E293B] bg-[#34D399] text-[#1E293B]">
                <GitBranch className="h-4 w-4" strokeWidth={2.5} />
              </span>
              Pipeline Summary
            </h2>
            <Link
              to="/pipelines"
              className="text-xs font-mono font-bold text-[#8B5CF6] hover:underline"
            >
              Manage →
            </Link>
          </div>

          {pipelines.length === 0 ? (
            <EmptyState
              title="No pipelines configured"
              description="Register a pipeline on the Pipeline Information page to associate sensors."
            />
          ) : (
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {pipelines.map((p) => (
                <div
                  key={p.pipeline_id}
                  className="rounded-xl border-2 border-[#1E293B] bg-[#FFFDF5] p-3 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-display text-sm font-bold text-[#1E293B]">
                      {p.name}
                    </div>
                    <div className="text-[11px] font-mono text-[#64748B]">
                      {p.pipeline_id} • {p.material} • {p.sensor_count ?? 0} sensor(s)
                    </div>
                  </div>
                  <StatusBadge status={p.monitoring_status || 'UNCERTAIN'} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="pg-sticker-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-extrabold text-[#1E293B]">
              Recent System Activity
            </h2>
            <span className="rounded-full border-2 border-[#1E293B] bg-[#FBBF24] px-3 py-0.5 text-[11px] font-mono font-bold text-[#1E293B]">
              Live Sync Log
            </span>
          </div>

          {activityLog.length === 0 && readings.length === 0 ? (
            <EmptyState
              title="No recent activity"
              description="System events and incoming telemetry batches will appear here in real time."
            />
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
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
                  className="rounded-xl border-2 border-[#E2E8F0] bg-[#F1F5F9] px-3 py-2 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#1E293B] truncate">
                        {entry.label}
                      </span>
                      {entry.data_source === 'demo' && (
                        <StatusBadge status="DEMO" />
                      )}
                    </div>
                    <p className="text-[11px] font-mono text-[#64748B] truncate">
                      {entry.detail}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono font-bold text-[#64748B] shrink-0">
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
