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
      <div className="pg-sticker-card p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1E293B]">
              Anomaly &amp; Leak Investigation Alerts
            </h1>
            {isDemoMode && <StatusBadge status="DEMO" />}
          </div>
          <p className="text-xs font-medium text-[#64748B] mt-0.5">
            Vibration anomalies require field verification and never independently confirm a pipeline leak.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {INVESTIGATION_FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilterStatus(status)}
              className={`rounded-full border-2 border-[#1E293B] px-3.5 py-1.5 min-h-[40px] text-xs font-bold cursor-pointer transition-all ${
                filterStatus === status
                  ? 'bg-[#8B5CF6] text-white shadow-[3px_3px_0px_#1E293B]'
                  : 'bg-white text-[#1E293B] hover:bg-[#FBBF24]'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border-2 border-[#1E293B] bg-[#FBBF24]/25 px-4 py-3 flex items-start gap-3 text-xs text-[#1E293B] pg-pop-shadow">
        <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#1E293B] bg-[#FBBF24] shrink-0">
          <Info className="h-4 w-4" strokeWidth={2.5} />
        </div>
        <span className="font-medium pt-0.5">
          <strong>Engineering Notice:</strong> Classifications distinguish{' '}
          <span className="font-mono font-bold">Suspicious</span> (unusual vibration deviation),{' '}
          <span className="font-mono font-bold">Uncertain</span> (insufficient data or missing baseline), and{' '}
          <span className="font-mono font-bold">Resolved after investigation</span>. Independent inspection is mandatory to confirm leakage.
        </span>
      </div>

      {actionError && (
        <div className="rounded-2xl border-2 border-[#1E293B] bg-[#F472B6]/25 px-4 py-2.5 text-xs font-bold text-[#1E293B]">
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
        <div className="space-y-5">
          {filteredAlerts.map((alert) => {
            const isResolved =
              alert.investigation_status === 'Resolved after investigation'
            return (
              <div
                key={alert.id}
                className="pg-bubble-card border-2 border-[#1E293B] bg-white p-5 shadow-[6px_6px_0px_#E2E8F0] space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-extrabold bg-[#FBBF24] border-2 border-[#1E293B] px-3 py-0.5 rounded-full text-[#1E293B]">
                      ALERT-{alert.id}
                    </span>
                    <StatusBadge status={alert.classification} />
                    <StatusBadge
                      status={alert.investigation_status}
                      label={alert.investigation_status}
                    />
                    <span className="rounded-full border-2 border-[#1E293B] bg-[#1E293B] px-3 py-0.5 font-mono text-[11px] font-bold text-white">
                      Severity: {alert.severity}
                    </span>
                    {alert.data_source === 'demo' && (
                      <StatusBadge status="DEMO" />
                    )}
                  </div>
                  <span className="font-mono text-xs font-bold text-[#64748B]">
                    {formatTimestamp(alert.detected_at)}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="rounded-xl border-2 border-[#E2E8F0] bg-[#FFFDF5] p-3">
                    <div className="text-[11px] font-bold uppercase tracking-wide text-[#64748B]">
                      Device / Pipeline
                    </div>
                    <div className="font-mono font-bold text-[#1E293B] mt-0.5">
                      {alert.device_id} → {alert.pipeline_id}
                    </div>
                  </div>
                  <div className="rounded-xl border-2 border-[#E2E8F0] bg-[#FFFDF5] p-3">
                    <div className="text-[11px] font-bold uppercase tracking-wide text-[#64748B]">
                      Observed Anomaly
                    </div>
                    <div className="font-bold text-[#1E293B] mt-0.5">
                      {alert.observed_anomaly || alert.classification}
                    </div>
                  </div>
                  <div className="rounded-xl border-2 border-[#E2E8F0] bg-[#FFFDF5] p-3">
                    <div className="text-[11px] font-bold uppercase tracking-wide text-[#64748B]">
                      Acknowledged
                    </div>
                    <div className="font-mono font-bold text-[#1E293B] mt-0.5">
                      {alert.acknowledged ? 'Yes' : 'Pending operator review'}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border-2 border-[#1E293B] bg-[#F1F5F9] p-3.5 text-xs text-[#1E293B]">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#8B5CF6] mb-1">
                    Detection Explanation
                  </div>
                  <p className="font-medium">{alert.reason}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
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
                    className="pg-input flex-1 min-w-[220px] px-3.5 py-2 text-xs font-medium min-h-[44px]"
                  />

                  <button
                    type="button"
                    disabled={busyId === alert.id}
                    onClick={() => handleUpdateStatus(alert, 'Suspicious')}
                    className="pg-btn-secondary px-4 py-2 text-xs min-h-[44px] disabled:opacity-50 cursor-pointer"
                  >
                    Mark Suspicious
                  </button>

                  <button
                    type="button"
                    disabled={busyId === alert.id}
                    onClick={() => handleUpdateStatus(alert, 'Uncertain')}
                    className="pg-btn-secondary px-4 py-2 text-xs min-h-[44px] disabled:opacity-50 cursor-pointer"
                  >
                    Mark Uncertain
                  </button>

                  <button
                    type="button"
                    disabled={busyId === alert.id || isResolved}
                    onClick={() =>
                      handleUpdateStatus(alert, 'Resolved after investigation')
                    }
                    className="pg-btn-candy inline-flex items-center gap-2 pl-4 pr-2.5 py-2 text-xs min-h-[44px] disabled:opacity-50 cursor-pointer"
                  >
                    <span>
                      {isResolved
                        ? 'Resolved after investigation'
                        : 'Acknowledge & Resolve'}
                    </span>
                    <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#1E293B] bg-white text-[#1E293B]">
                      <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2.5} />
                    </span>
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
