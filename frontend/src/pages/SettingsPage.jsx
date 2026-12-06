import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  FlaskConical,
  Radio,
  Save,
  Trash2,
} from 'lucide-react'
import { useMonitoring } from '../context/MonitoringContext'
import { StatusBadge } from '../components/StatusBadge'

export function SettingsPage() {
  const {
    settings,
    dataSourceMode,
    isDemoMode,
    switchDataSourceMode,
    triggerDemoBatch,
    clearDemo,
    updateSystemSettings,
  } = useMonitoring()

  const [form, setForm] = useState({
    heartbeat_timeout_seconds: 30,
    min_fft_samples: 64,
    rms_suspicious_ratio: 2.2,
    peak_suspicious_ratio: 2.5,
    zscore_suspicious_threshold: 3.0,
    spectral_shift_hz_threshold: 45.0,
    enable_signal_filter: true,
    highpass_cutoff_hz: 15.0,
    operator_name: 'Field Operator',
    operator_email: 'operator@aquasentinel.local',
    operator_role: 'Pipeline Engineer',
    notify_on_suspicious: true,
    notify_on_uncertain: false,
  })
  const [saving, setSaving] = useState(false)
  const [statusMsg, setStatusMsg] = useState(null)

  useEffect(() => {
    if (settings) {
      setForm((prev) => ({
        ...prev,
        ...settings,
      }))
    }
  }, [settings])

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setStatusMsg(null)
    try {
      await updateSystemSettings({
        heartbeat_timeout_seconds: Number(form.heartbeat_timeout_seconds),
        min_fft_samples: Number(form.min_fft_samples),
        rms_suspicious_ratio: Number(form.rms_suspicious_ratio),
        peak_suspicious_ratio: Number(form.peak_suspicious_ratio),
        zscore_suspicious_threshold: Number(form.zscore_suspicious_threshold),
        spectral_shift_hz_threshold: Number(form.spectral_shift_hz_threshold),
        enable_signal_filter: Boolean(form.enable_signal_filter),
        highpass_cutoff_hz: Number(form.highpass_cutoff_hz),
        operator_name: form.operator_name,
        operator_email: form.operator_email,
        operator_role: form.operator_role,
        notify_on_suspicious: Boolean(form.notify_on_suspicious),
        notify_on_uncertain: Boolean(form.notify_on_uncertain),
      })
      setStatusMsg({
        type: 'success',
        text: 'Monitoring parameters, profile, and notification settings saved.',
      })
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err.message || 'Failed to save settings',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-8">
      <div className="pg-sticker-card p-5">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1E293B]">
          Platform Settings &amp; Data Source Control
        </h1>
        <p className="text-xs font-medium text-[#64748B] mt-0.5">
          Configure hardware vs. demonstration mode, signal-processing thresholds, operator profile, and notification preferences.
        </p>
      </div>

      {/* Data Source Mode Card */}
      <section className="pg-sticker-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-extrabold text-[#1E293B]">
              Telemetry Data Source Mode
            </h2>
            <p className="text-xs font-medium text-[#64748B]">
              Hardware and demonstration data are stored separately and never mixed.
            </p>
          </div>
          <StatusBadge
            status={isDemoMode ? 'DEMO' : 'ONLINE'}
            label={isDemoMode ? 'DEMO DATA MODE' : 'HARDWARE MODE'}
            size="lg"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => switchDataSourceMode('hardware')}
            className={`text-left rounded-2xl border-2 border-[#1E293B] p-4 transition-all cursor-pointer ${
              dataSourceMode === 'hardware'
                ? 'bg-[#34D399]/30 shadow-[4px_4px_0px_#1E293B]'
                : 'bg-[#F1F5F9] hover:bg-white'
            }`}
          >
            <div className="flex items-center gap-2.5 font-display text-base font-extrabold text-[#1E293B]">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#1E293B] bg-[#34D399]">
                <Radio className="h-4 w-4" strokeWidth={2.5} />
              </span>
              Hardware Mode (ESP32 REST API)
            </div>
            <p className="text-xs font-medium text-[#64748B] mt-2">
              Accepts live HTTP POST payloads from ESP32 devices. Zero fake connection states or simulated values.
            </p>
          </button>

          <button
            type="button"
            onClick={() => switchDataSourceMode('demo')}
            className={`text-left rounded-2xl border-2 border-[#1E293B] p-4 transition-all cursor-pointer ${
              dataSourceMode === 'demo'
                ? 'bg-[#FBBF24]/35 shadow-[4px_4px_0px_#1E293B]'
                : 'bg-[#F1F5F9] hover:bg-white'
            }`}
          >
            <div className="flex items-center gap-2.5 font-display text-base font-extrabold text-[#1E293B]">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#1E293B] bg-[#FBBF24]">
                <FlaskConical className="h-4 w-4" strokeWidth={2.5} />
              </span>
              Demonstration Mode (Simulated Readings)
            </div>
            <p className="text-xs font-medium text-[#64748B] mt-2">
              Generates explicitly labelled DEMO DATA streams to test the FFT pipeline, baseline comparisons, and alert triage without physical hardware.
            </p>
          </button>
        </div>

        {isDemoMode && (
          <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t-2 border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => triggerDemoBatch('normal')}
              className="pg-btn-secondary px-4 py-2 text-xs min-h-[44px] cursor-pointer"
            >
              Simulate Normal Batch (DEMO)
            </button>
            <button
              type="button"
              onClick={() => triggerDemoBatch('suspicious')}
              className="pg-btn-candy px-4 py-2 text-xs min-h-[44px] cursor-pointer"
            >
              Simulate Suspicious Anomaly (DEMO)
            </button>
            <button
              type="button"
              onClick={() => triggerDemoBatch('uncertain')}
              className="pg-btn-secondary px-4 py-2 text-xs min-h-[44px] cursor-pointer"
            >
              Simulate Insufficient Sample (UNCERTAIN)
            </button>
            <button
              type="button"
              onClick={clearDemo}
              className="pg-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 text-xs min-h-[44px] cursor-pointer ml-auto"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={2.5} />
              Clear Demo Data
            </button>
          </div>
        )}
      </section>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Configurable Signal Processing & Device Parameters */}
        <section className="pg-sticker-card overflow-hidden">
          <div className="bg-[#8B5CF6] border-b-2 border-[#1E293B] px-5 py-3 text-white">
            <h2 className="font-display text-lg font-extrabold">
              Configurable Monitoring &amp; Signal Processing Thresholds
            </h2>
            <p className="text-xs text-white/90">
              Thresholds are configurable per deployment and should be calibrated with field testing.
            </p>
          </div>

          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <FieldInput
              label="Heartbeat Timeout (sec)"
              type="number"
              value={form.heartbeat_timeout_seconds}
              onChange={(v) =>
                setForm({ ...form, heartbeat_timeout_seconds: v })
              }
            />
            <FieldInput
              label="Minimum FFT Samples"
              type="number"
              value={form.min_fft_samples}
              onChange={(v) => setForm({ ...form, min_fft_samples: v })}
            />
            <FieldInput
              label="RMS Suspicious Ratio"
              type="number"
              step="0.1"
              value={form.rms_suspicious_ratio}
              onChange={(v) => setForm({ ...form, rms_suspicious_ratio: v })}
            />
            <FieldInput
              label="Peak Suspicious Ratio"
              type="number"
              step="0.1"
              value={form.peak_suspicious_ratio}
              onChange={(v) => setForm({ ...form, peak_suspicious_ratio: v })}
            />
            <FieldInput
              label="Z-Score Threshold (σ)"
              type="number"
              step="0.1"
              value={form.zscore_suspicious_threshold}
              onChange={(v) =>
                setForm({ ...form, zscore_suspicious_threshold: v })
              }
            />
            <FieldInput
              label="Spectral Shift Threshold (Hz)"
              type="number"
              step="1"
              value={form.spectral_shift_hz_threshold}
              onChange={(v) =>
                setForm({ ...form, spectral_shift_hz_threshold: v })
              }
            />
            <FieldInput
              label="High-Pass Cutoff (Hz)"
              type="number"
              step="1"
              value={form.highpass_cutoff_hz}
              onChange={(v) => setForm({ ...form, highpass_cutoff_hz: v })}
            />
            <div className="flex items-end pb-1">
              <label className="inline-flex items-center gap-2 rounded-xl border-2 border-[#CBD5E1] bg-[#FFFDF5] px-3 py-2 text-xs font-bold text-[#1E293B] cursor-pointer w-full min-h-[42px]">
                <input
                  type="checkbox"
                  checked={Boolean(form.enable_signal_filter)}
                  onChange={(e) =>
                    setForm({ ...form, enable_signal_filter: e.target.checked })
                  }
                  className="accent-[#8B5CF6] h-4 w-4"
                />
                High-Pass Noise Filter
              </label>
            </div>
          </div>
        </section>

        {/* Operator Profile & Notification Preferences */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="pg-sticker-card overflow-hidden">
            <div className="bg-[#F472B6] border-b-2 border-[#1E293B] px-5 py-3 text-white">
              <h2 className="font-display text-lg font-extrabold">
                Operator Profile
              </h2>
            </div>
            <div className="p-5 space-y-3">
              <FieldInput
                label="Operator Name"
                type="text"
                value={form.operator_name}
                onChange={(v) => setForm({ ...form, operator_name: v })}
              />
              <FieldInput
                label="Email"
                type="email"
                value={form.operator_email}
                onChange={(v) => setForm({ ...form, operator_email: v })}
              />
              <FieldInput
                label="Role"
                type="text"
                value={form.operator_role}
                onChange={(v) => setForm({ ...form, operator_role: v })}
              />
            </div>
          </section>

          <section className="pg-sticker-card overflow-hidden">
            <div className="bg-[#FBBF24] border-b-2 border-[#1E293B] px-5 py-3 text-[#1E293B]">
              <h2 className="font-display text-lg font-extrabold">
                Notification Preferences
              </h2>
            </div>
            <div className="p-5 space-y-3 text-xs font-medium text-[#1E293B]">
              <label className="flex items-center gap-3 rounded-xl border-2 border-[#E2E8F0] bg-[#FFFDF5] p-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.notify_on_suspicious)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      notify_on_suspicious: e.target.checked,
                    })
                  }
                  className="accent-[#8B5CF6] h-4 w-4"
                />
                <span>
                  Highlight Suspicious vibration anomaly alerts immediately
                </span>
              </label>
              <label className="flex items-center gap-3 rounded-xl border-2 border-[#E2E8F0] bg-[#FFFDF5] p-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.notify_on_uncertain)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      notify_on_uncertain: e.target.checked,
                    })
                  }
                  className="accent-[#8B5CF6] h-4 w-4"
                />
                <span>
                  Raise notifications for Uncertain / insufficient-data events
                </span>
              </label>
            </div>
          </section>
        </div>

        {statusMsg && (
          <div
            className={`rounded-2xl border-2 border-[#1E293B] px-4 py-2.5 text-xs font-bold flex items-center gap-2 pg-pop-shadow ${
              statusMsg.type === 'success'
                ? 'bg-[#34D399]/30 text-[#1E293B]'
                : 'bg-[#F472B6]/25 text-[#1E293B]'
            }`}
          >
            {statusMsg.type === 'success' && (
              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2.5} />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="pg-btn-candy inline-flex items-center gap-2 pl-5 pr-3 py-2.5 text-xs min-h-[48px] disabled:opacity-50 cursor-pointer"
          >
            <span>{saving ? 'Saving...' : 'Save Configuration'}</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#1E293B] bg-white text-[#1E293B]">
              <Save className="h-3.5 w-3.5" strokeWidth={2.5} />
            </span>
          </button>
        </div>
      </form>
    </div>
  )
}

function FieldInput({ label, type = 'text', step, value, onChange }) {
  return (
    <div>
      <label className="block text-[11px] font-bold uppercase tracking-wide text-[#64748B] mb-1">
        {label}
      </label>
      <input
        type={type}
        step={step}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        className="pg-input w-full px-3 py-2 text-xs font-mono font-bold"
      />
    </div>
  )
}
