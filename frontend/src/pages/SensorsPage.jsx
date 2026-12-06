import { useState } from 'react'
import { CheckCircle2, Cpu, Plus } from 'lucide-react'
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
    <div className="space-y-8">
      <div className="pg-sticker-card p-5">
        <div className="flex items-center gap-2.5">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1E293B]">
            Sensor Management &amp; Device Registry
          </h1>
          {isDemoMode && <StatusBadge status="DEMO" />}
        </div>
        <p className="text-xs font-medium text-[#64748B] mt-0.5">
          Device online status is determined strictly by backend heartbeat timeout against received ESP32 payloads.
        </p>
      </div>

      {/* Registration Form */}
      <section className="pg-sticker-card overflow-hidden">
        <div className="bg-[#8B5CF6] border-b-2 border-[#1E293B] px-5 py-3 text-white flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#1E293B] bg-white text-[#1E293B]">
            <Plus className="h-4 w-4" strokeWidth={2.5} />
          </span>
          <h2 className="font-display text-lg font-extrabold">
            Register ESP32 Sensor Node
          </h2>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-[#64748B] mb-1">
              Device ID *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. AS-001"
              value={form.device_id}
              onChange={(e) => setForm({ ...form, device_id: e.target.value })}
              className="pg-input w-full px-3 py-2 text-xs font-mono font-bold"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-[#64748B] mb-1">
              Sensor Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Main Valve Piezo A"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="pg-input w-full px-3 py-2 text-xs font-medium"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-[#64748B] mb-1">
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
              className="pg-input w-full px-3 py-2 text-xs font-mono font-bold"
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
            <label className="block text-[11px] font-bold uppercase tracking-wide text-[#64748B] mb-1">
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
              className="pg-input w-full px-3 py-2 text-xs font-mono font-bold"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-[#64748B] mb-1">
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
              className="pg-input w-full px-3 py-2 text-xs font-mono font-bold"
            >
              <option value="raw_adc_counts">raw_adc_counts (uncalibrated)</option>
              <option value="normalized_voltage">normalized_voltage (uncalibrated)</option>
              <option value="mm/s">mm/s (only if hardware calibrated)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-[#64748B] mb-1">
              Mounting / Zone Note
            </label>
            <input
              type="text"
              placeholder="e.g. Vault 2 clamp mount"
              value={form.location_description}
              onChange={(e) =>
                setForm({ ...form, location_description: e.target.value })
              }
              className="pg-input w-full px-3 py-2 text-xs font-medium"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-[#64748B] mb-1">
              Firmware Tag
            </label>
            <input
              type="text"
              value={form.firmware_version}
              onChange={(e) =>
                setForm({ ...form, firmware_version: e.target.value })
              }
              className="pg-input w-full px-3 py-2 text-xs font-mono font-bold"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={submitting}
              className="pg-btn-candy w-full px-4 py-2 text-xs min-h-[44px] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Registering...' : 'Register Sensor'}
            </button>
          </div>
        </form>

        {feedback && (
          <div
            className={`mx-5 mb-5 rounded-xl border-2 border-[#1E293B] px-3.5 py-2.5 text-xs font-bold flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-[#34D399]/30 text-[#1E293B]'
                : 'bg-[#F472B6]/25 text-[#1E293B]'
            }`}
          >
            {feedback.type === 'success' && (
              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2.5} />
            )}
            <span>{feedback.message}</span>
          </div>
        )}
      </section>

      {/* Sensor Table */}
      <section className="pg-sticker-card overflow-hidden">
        <div className="px-5 py-3.5 border-b-2 border-[#1E293B] bg-[#FBBF24] flex items-center justify-between">
          <h2 className="font-display text-lg font-extrabold text-[#1E293B]">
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
              <thead className="bg-[#F1F5F9] text-[11px] font-bold uppercase tracking-wider text-[#64748B] border-b-2 border-[#1E293B]">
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
              <tbody className="divide-y-2 divide-[#E2E8F0]">
                {sensors.map((sensor) => (
                  <tr key={sensor.device_id} className="hover:bg-[#FFFDF5]">
                    <td className="px-4 py-3 font-mono font-bold text-[#8B5CF6]">
                      {sensor.device_id}
                      {sensor.data_source === 'demo' && (
                        <div className="mt-1">
                          <StatusBadge status="DEMO" />
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-[#1E293B]">
                        {sensor.name}
                      </div>
                      <div className="text-[11px] text-[#64748B]">
                        {sensor.location_description || 'No mounting note'}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-[#1E293B]">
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
                      <div className="text-[11px] font-mono text-[#64748B] mt-1">
                        {formatRelativeAge(sensor.last_seen_at)}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums">
                      {sensor.last_rms !== null &&
                      sensor.last_rms !== undefined ? (
                        <div>
                          <span className="font-bold text-[#1E293B]">
                            RMS {formatMetric(sensor.last_rms, 4)}
                          </span>
                          <div className="mt-1">
                            <StatusBadge
                              status={sensor.last_classification || 'UNCERTAIN'}
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="text-[#64748B]">No readings yet</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#1E293B]">
                      <div className="font-bold">
                        {sensor.sampling_rate_hz
                          ? `${sensor.sampling_rate_hz} Hz`
                          : 'Unspecified'}
                      </div>
                      <div className="text-[#64748B]">
                        {formatUnitLabel(sensor.signal_unit)}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-[#64748B]">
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
