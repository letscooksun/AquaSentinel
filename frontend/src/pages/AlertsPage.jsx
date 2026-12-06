import { useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react'
import { useMonitoring } from '../context/MonitoringContext'
import { StatusBadge } from '../components/StatusBadge'
import { EmptyState } from '../components/EmptyState'
import { formatTimestamp } from '../utils/formatters'

const INVESTIGATION_FILTERS = [
  'ALL',
  'Suspicious',
  'Uncertain',
  'Resolved after investigation',
]

export function AlertsPage() {
  const { alerts, acknowledgeAlert, isDemoMode } = useMonitoring()
  const [filterStatus, setFilterStatus] = useState('ALL')
  const [notesById, setNotesById] = useState({})
  const [busyId, setBusyId] = useState(null)
  const [actionError, setActionError] = useState(null)

  const filteredAlerts = useMemo(() => {
    if (filterStatus === 'ALL') return alerts
    return alerts.filter((a) => a.investigation_status === filterStatus)
  }, [alerts, filterStatus])

  const handleUpdateStatus = async (alert, nextStatus) => {
    setBusyId(alert.id)
    setActionError(null)
    try {
      await acknowledgeAlert(alert.id, {
        investigation_status: nextStatus,
        investigation_notes:
          notesById[alert.id] ?? alert.investigation_notes ?? '',
        acknowledged: true,
      })
    } catch (err) {
      setActionError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold text-slate-100">
              Anomaly &amp; Leak Investigation Alerts
            </h1>
            {isDemoMode && <StatusBadge status="DEMO" />}
          </div>
          <p className="text-xs text-slate-400">
            Vibration anomalies require field verification and never independently confirm a pipeline leak.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {INVESTIGATION_FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilterStatus(status)}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                filterStatus === status
                  ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                  : 'border-[#1e2d44] bg-[#0f1724] text-slate-400 hover:text-slate-200'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-amber-500/30 bg-amber-950/20 px-4 py-2.5 flex items-start gap-2.5 text-xs text-amber-200">
        <Info className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
        <span>
          <strong>Engineering Notice:</strong> Classifications distinguish{' '}
          <span className="font-mono">Suspicious</span> (unusual vibration deviation),{' '}
          <span className="font-mono">Uncertain</span> (insufficient data or missing baseline), and{' '}
          <span className="font-mono">Resolved after investigation</span>. Independent inspection is mandatory to confirm leakage.
        </span>
      </div>

      {actionError && (
        <div className="rounded-md border border-rose-500/40 bg-rose-950/30 px-4 py-2 text-xs text-rose-200">
          {actionError}
        </div>
      )}

      {filteredAlerts.length === 0 ? (
        <EmptyState
          icon={AlertTriangle}
          title="No alerts match the selected filter"
          description="Incoming suspicious or uncertain vibration events will be logged here with their signal-processing rationale."
        />
      ) : (
        <div className="space-y-3">
          {filteredAlerts.map((alert) => {
            const isResolved =
              alert.investigation_status === 'Resolved after investigation'
            return (
              <div
                key={alert.id}
                className="rounded-lg border border-[#1e2d44] bg-[#0f1724] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-200">
                      ALERT-{alert.id}
                    </span>
                    <StatusBadge status={alert.classification} />
                    <StatusBadge
                      status={alert.investigation_status}
                      label={alert.investigation_status}
                    />
                    <span className="rounded border border-[#243652] bg-[#0b111d] px-2 py-0.5 font-mono text-[11px] text-slate-300">
                      Severity: {alert.severity}
                    </span>
                    {alert.data_source === 'demo' && (
                      <StatusBadge status="DEMO" />
                    )}
                  </div>
                  <span className="font-mono text-xs text-slate-400">
                    {formatTimestamp(alert.detected_at)}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="rounded border border-[#1e2d44] bg-[#0b111d] p-2.5">
                    <div className="text-[11px] text-slate-400">Device / Pipeline</div>
                    <div className="font-mono text-slate-200 mt-0.5">
                      {alert.device_id} → {alert.pipeline_id}
                    </div>
                  </div>
                  <div className="rounded border border-[#1e2d44] bg-[#0b111d] p-2.5">
                    <div className="text-[11px] text-slate-400">Observed Anomaly</div>
                    <div className="text-slate-200 mt-0.5">
                      {alert.observed_anomaly || alert.classification}
                    </div>
                  </div>
                  <div className="rounded border border-[#1e2d44] bg-[#0b111d] p-2.5">
                    <div className="text-[11px] text-slate-400">Acknowledged</div>
                    <div className="font-mono text-slate-200 mt-0.5">
                      {alert.acknowledged ? 'Yes' : 'Pending operator review'}
                    </div>
                  </div>
                </div>

                <div className="rounded border border-[#1e2d44] bg-[#0b111d] p-3 text-xs text-slate-300">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1">
                    Detection Explanation
                  </div>
                  <p>{alert.reason}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input
                    type="text"
                    placeholder="Add field investigation note..."
                    value={
                      notesById[alert.id] ?? alert.investigation_notes ?? ''
                    }
                    onChange={(e) =>
                      setNotesById((prev) => ({
                        ...prev,
                        [alert.id]: e.target.value,
                      }))
                    }
                    className="flex-1 min-w-[220px] rounded-md border border-[#243652] bg-[#0b111d] px-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                  />

                  <button
                    type="button"
                    disabled={busyId === alert.id}
                    onClick={() => handleUpdateStatus(alert, 'Suspicious')}
                    className="rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/20 disabled:opacity-50 cursor-pointer"
                  >
                    Mark Suspicious
                  </button>

                  <button
                    type="button"
                    disabled={busyId === alert.id}
                    onClick={() => handleUpdateStatus(alert, 'Uncertain')}
                    className="rounded-md border border-slate-500/40 bg-slate-500/10 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-500/20 disabled:opacity-50 cursor-pointer"
                  >
                    Mark Uncertain
                  </button>

                  <button
                    type="button"
                    disabled={busyId === alert.id || isResolved}
                    onClick={() =>
                      handleUpdateStatus(alert, 'Resolved after investigation')
                    }
                    className="inline-flex items-center gap-1.5 rounded-md border border-teal-500/40 bg-teal-500/15 px-3 py-1.5 text-xs font-medium text-teal-200 hover:bg-teal-500/25 disabled:opacity-50 cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {isResolved
                      ? 'Resolved after investigation'
                      : 'Acknowledge & Resolve'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
