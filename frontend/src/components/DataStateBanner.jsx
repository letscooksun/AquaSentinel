import {
  AlertTriangle,
  FlaskConical,
  Radio,
  RefreshCw,
  WifiOff,
} from 'lucide-react'
import { useMonitoring } from '../context/MonitoringContext'

export function DataStateBanner() {
  const {
    isDemoMode,
    wsStatus,
    wsReconnectAttempt,
    reconnectWs,
    error,
    refreshAll,
  } = useMonitoring()

  return (
    <div className="space-y-3 mb-6">
      {isDemoMode ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#1E293B] bg-[#FBBF24]/30 px-4 py-3 text-xs text-[#1E293B] pg-pop-shadow">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#1E293B] bg-[#FBBF24] text-[#1E293B] shrink-0">
              <FlaskConical className="h-4 w-4" strokeWidth={2.5} />
            </div>
            <div>
              <span className="font-mono font-bold uppercase tracking-wider bg-[#FBBF24] border-2 border-[#1E293B] text-[#1E293B] px-2.5 py-0.5 rounded-full mr-2">
                DEMO DATA MODE
              </span>
              <span className="font-medium text-[#1E293B]">
                Displaying simulated vibration streams for engineering evaluation. Simulated records are strictly isolated from ESP32 hardware telemetry.
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#1E293B] bg-white px-4 py-2.5 text-xs text-[#1E293B] shadow-[4px_4px_0px_#E2E8F0]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#1E293B] bg-[#34D399] text-[#1E293B] shrink-0">
              <Radio className="h-4 w-4" strokeWidth={2.5} />
            </div>
            <div>
              <span className="font-mono font-bold uppercase tracking-wider bg-[#8B5CF6] border-2 border-[#1E293B] text-white px-2.5 py-0.5 rounded-full mr-2">
                HARDWARE TELEMETRY MODE
              </span>
              <span className="font-medium text-[#64748B]">
                Awaiting or processing real ESP32 HTTP REST payloads. Anomaly flags indicate unusual vibration patterns requiring independent validation — not confirmed leaks.
              </span>
            </div>
          </div>
        </div>
      )}

      {wsStatus !== 'connected' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#1E293B] bg-[#F1F5F9] px-4 py-2.5 text-xs text-[#1E293B] pg-pop-shadow">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#1E293B] bg-[#F472B6] text-white shrink-0">
              <WifiOff className="h-4 w-4" strokeWidth={2.5} />
            </div>
            <span className="font-medium">
              WebSocket stream is{' '}
              <span className="font-mono font-bold uppercase bg-[#FBBF24] border border-[#1E293B] px-2 py-0.5 rounded-full">
                {wsStatus}
              </span>
              {wsReconnectAttempt > 0
                ? ` (reconnect attempt #${wsReconnectAttempt})`
                : ''}
              . Real-time pushes paused until stream reconnects.
            </span>
          </div>
          <button
            type="button"
            onClick={reconnectWs}
            className="pg-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 font-mono text-[11px] min-h-[40px] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" strokeWidth={2.5} />
            Reconnect
          </button>
        </div>
      )}

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#1E293B] bg-[#F472B6]/20 px-4 py-3 text-xs text-[#1E293B] pg-pop-shadow">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#1E293B] bg-[#F472B6] text-white shrink-0">
              <AlertTriangle className="h-4 w-4" strokeWidth={2.5} />
            </div>
            <span className="font-bold">Backend error: {error}</span>
          </div>
          <button
            type="button"
            onClick={() => refreshAll()}
            className="pg-btn-candy inline-flex items-center gap-1.5 px-4 py-1.5 font-mono text-[11px] min-h-[40px] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" strokeWidth={2.5} />
            Retry
          </button>
        </div>
      )}
    </div>
  )
}
