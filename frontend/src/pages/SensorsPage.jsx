import { useState } from 'react'
import { Cpu, Plus, CheckCircle2 } from 'lucide-react'
import { useMonitoring } from '../context/MonitoringContext'
import { StatusBadge } from '../components/StatusBadge'
import { EmptyState } from '../components/EmptyState'
import {
  formatMetric,
  formatRelativeAge,
  formatTimestamp,
  formatUnitLabel,
} from '../utils/formatters'

export function SensorsPage() {
  const { sensors, pipelines, registerNewSensor, isDemoMode } = useMonitoring()

  const [form, setForm] = useState({
    device_id: '',
    name: '',
    pipeline_id: '',
    sampling_rate_hz: 1000,
    signal_unit: 'raw_adc_counts',
    is_calibrated: false,
    location_description: '',
    firmware_version: 'esp32-piezo-v1',
  })
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setFeedback(null)
    try {
      await registerNewSensor({
        ...form,
        pipeline_id: form.pipeline_id || pipelines[0]?.pipeline_id || 'PIPE-001',
        sampling_rate_hz: Number(form.sampling_rate_hz) || 1000,
        data_source: isDemoMode ? 'demo' : 'hardware',
      })
      setFeedback({
        type: 'success',
        message: `Sensor ${form.device_id} registered successfully.`,
      })
      setForm({
        device_id: '',
        name: '',
        pipeline_id: '',
        sampling_rate_hz: 1000,
        signal_unit: 'raw_adc_counts',
        is_calibrated: false,
        location_description: '',
        firmware_version: 'esp32-piezo-v1',
      })
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to register sensor',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-semibold text-slate-100">
            Sensor Management &amp; Device Registry
          </h1>
          {isDemoMode && <StatusBadge status="DEMO" />}
        </div>
        <p className="text-xs text-slate-400">
          Device online status is determined strictly by backend heartbeat timeout against received ESP32 payloads.
        </p>
      </div>

      {/* Registration Form */}
      <section className="rounded-lg border border-[#1e2d44] bg-[#0f1724] p-4">
        <h2 className="text-sm font-semibold text-slate-100 mb-3 flex items-center gap-2">
          <Plus className="h-4 w-4 text-cyan-400" />
          Register ESP32 Sensor Node
        </h2>

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              Device ID *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. AS-001"
              value={form.device_id}
              onChange={(e) => setForm({ ...form, device_id: e.target.value })}
              className="w-full rounded-md border border-[#243652] bg-[#0b111d] px-3 py-1.5 text-xs font-mono text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              Sensor Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Main Valve Piezo A"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-md border border-[#243652] bg-[#0b111d] px-3 py-1.5 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              Associated Pipeline ID *
            </label>
            <input
              type="text"
              required
              list="pipeline-id-options"
              placeholder="e.g. PIPE-001"
              value={form.pipeline_id}
              onChange={(e) =>
                setForm({ ...form, pipeline_id: e.target.value })
              }
              className="w-full rounded-md border border-[#243652] bg-[#0b111d] px-3 py-1.5 text-xs font-mono text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
            <datalist id="pipeline-id-options">
              {pipelines.map((p) => (
                <option key={p.pipeline_id} value={p.pipeline_id}>
                  {p.name}
                </option>
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              Sampling Rate (Hz)
            </label>
            <input
              type="number"
              min={50}
              max={50000}
              value={form.sampling_rate_hz}
              onChange={(e) =>
                setForm({ ...form, sampling_rate_hz: e.target.value })
              }
              className="w-full rounded-md border border-[#243652] bg-[#0b111d] px-3 py-1.5 text-xs font-mono text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              Signal Unit / Calibration
            </label>
            <select
              value={form.signal_unit}
              onChange={(e) =>
                setForm({
                  ...form,
                  signal_unit: e.target.value,
                  is_calibrated: e.target.value === 'mm/s',
                })
              }
              className="w-full rounded-md border border-[#243652] bg-[#0b111d] px-3 py-1.5 text-xs font-mono text-slate-100 focus:border-cyan-400 focus:outline-none"
            >
              <option value="raw_adc_counts">raw_adc_counts (uncalibrated)</option>
              <option value="normalized_voltage">normalized_voltage (uncalibrated)</option>
              <option value="mm/s">mm/s (only if hardware calibrated)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              Mounting / Zone Note
            </label>
            <input
              type="text"
              placeholder="e.g. Vault 2 clamp mount"
              value={form.location_description}
              onChange={(e) =>
                setForm({ ...form, location_description: e.target.value })
              }
              className="w-full rounded-md border border-[#243652] bg-[#0b111d] px-3 py-1.5 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              Firmware Tag
            </label>
            <input
              type="text"
              value={form.firmware_version}
              onChange={(e) =>
                setForm({ ...form, firmware_version: e.target.value })
              }
              className="w-full rounded-md border border-[#243652] bg-[#0b111d] px-3 py-1.5 text-xs font-mono text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md border border-cyan-500/40 bg-cyan-500/15 px-4 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Registering...' : 'Register Sensor'}
            </button>
          </div>
        </form>

        {feedback && (
          <div
            className={`mt-3 rounded border px-3 py-2 text-xs flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/35 bg-rose-500/10 text-rose-200'
            }`}
          >
            {feedback.type === 'success' && (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}
      </section>

      {/* Sensor Table */}
      <section className="rounded-lg border border-[#1e2d44] bg-[#0f1724] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#1e2d44] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-100">
            Registered Sensors ({sensors.length})
          </h2>
        </div>

        {sensors.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Cpu}
              title="No sensors registered for active mode"
              description="Use the registration form above or POST /api/sensors/register from your commissioning script."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0b111d] text-[11px] font-mono uppercase tracking-wider text-slate-400 border-b border-[#1e2d44]">
                <tr>
                  <th className="px-4 py-3">Device ID</th>
                  <th className="px-4 py-3">Sensor Name</th>
                  <th className="px-4 py-3">Pipeline</th>
                  <th className="px-4 py-3">Connection</th>
                  <th className="px-4 py-3">Last Reading</th>
                  <th className="px-4 py-3">Sampling &amp; Unit</th>
                  <th className="px-4 py-3">Registration Info</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e2d44]">
                {sensors.map((sensor) => (
                  <tr key={sensor.device_id} className="hover:bg-[#152033]/50">
                    <td className="px-4 py-3 font-mono font-medium text-cyan-300">
                      {sensor.device_id}
                      {sensor.data_source === 'demo' && (
                        <div className="mt-1">
                          <StatusBadge status="DEMO" />
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-200">
                        {sensor.name}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {sensor.location_description || 'No mounting note'}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-300">
                      {sensor.pipeline_id}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        status={
                          sensor.is_online
                            ? 'ONLINE'
                            : sensor.is_stale
                            ? 'STALE'
                            : 'OFFLINE'
                        }
                      />
                      <div className="text-[11px] text-slate-400 mt-1">
                        {formatRelativeAge(sensor.last_seen_at)}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums">
                      {sensor.last_rms !== null && sensor.last_rms !== undefined ? (
                        <div>
                          <span className="text-slate-200">
                            RMS {formatMetric(sensor.last_rms, 4)}
                          </span>
                          <div className="mt-1">
                            <StatusBadge
                              status={sensor.last_classification || 'UNCERTAIN'}
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-500">No readings yet</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-300">
                      <div>
                        {sensor.sampling_rate_hz
                          ? `${sensor.sampling_rate_hz} Hz`
                          : 'Unspecified'}
                      </div>
                      <div className="text-slate-400">
                        {formatUnitLabel(sensor.signal_unit)}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-slate-400">
                      <div>FW: {sensor.firmware_version || '—'}</div>
                      <div className="font-mono">
                        Reg: {formatTimestamp(sensor.created_at)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
