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
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-slate-100">
          Platform Settings &amp; Data Source Control
        </h1>
        <p className="text-xs text-slate-400">
          Configure hardware vs. demonstration mode, signal-processing thresholds, operator profile, and notification preferences.
        </p>
      </div>

      {/* Data Source Mode Card */}
      <section className="rounded-lg border border-[#1e2d44] bg-[#0f1724] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Telemetry Data Source Mode
            </h2>
            <p className="text-xs text-slate-400">
              Hardware and demonstration data are stored separately and never mixed.
            </p>
          </div>
          <StatusBadge
            status={isDemoMode ? 'DEMO' : 'ONLINE'}
            label={isDemoMode ? 'DEMO DATA MODE' : 'HARDWARE MODE'}
            size="lg"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => switchDataSourceMode('hardware')}
            className={`text-left rounded-lg border p-3.5 transition-colors cursor-pointer ${
              dataSourceMode === 'hardware'
                ? 'border-cyan-500/50 bg-cyan-500/10'
                : 'border-[#1e2d44] bg-[#0b111d] hover:bg-[#152033]'
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
              <Radio className="h-4 w-4 text-cyan-400" />
              Hardware Mode (ESP32 REST API)
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Accepts live HTTP POST payloads from ESP32 devices. Zero fake connection states or simulated values.
            </p>
          </button>

          <button
            type="button"
            onClick={() => switchDataSourceMode('demo')}
            className={`text-left rounded-lg border p-3.5 transition-colors cursor-pointer ${
              dataSourceMode === 'demo'
                ? 'border-sky-500/50 bg-sky-500/10'
                : 'border-[#1e2d44] bg-[#0b111d] hover:bg-[#152033]'
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
              <FlaskConical className="h-4 w-4 text-sky-400" />
              Demonstration Mode (Simulated Readings)
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Generates explicitly labelled DEMO DATA streams to test the FFT pipeline, baseline comparisons, and alert triage without physical hardware.
            </p>
          </button>
        </div>

        {isDemoMode && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#1e2d44]">
            <button
              type="button"
              onClick={() => triggerDemoBatch('normal')}
              className="rounded-md border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-200 hover:bg-sky-500/20 cursor-pointer"
            >
              Simulate Normal Batch (DEMO)
            </button>
            <button
              type="button"
              onClick={() => triggerDemoBatch('suspicious')}
              className="rounded-md border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/25 cursor-pointer"
            >
              Simulate Suspicious Anomaly (DEMO)
            </button>
            <button
              type="button"
              onClick={() => triggerDemoBatch('uncertain')}
              className="rounded-md border border-slate-500/40 bg-slate-500/15 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-500/25 cursor-pointer"
            >
              Simulate Insufficient Sample (UNCERTAIN)
            </button>
            <button
              type="button"
              onClick={clearDemo}
              className="inline-flex items-center gap-1.5 rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/20 cursor-pointer ml-auto"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Demo Data
            </button>
          </div>
        )}
      </section>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Configurable Signal Processing & Device Parameters */}
        <section className="rounded-lg border border-[#1e2d44] bg-[#0f1724] p-4 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Configurable Monitoring &amp; Signal Processing Thresholds
            </h2>
            <p className="text-xs text-slate-400">
              Thresholds are configurable per deployment and should be calibrated with field testing.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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
              <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.enable_signal_filter)}
                  onChange={(e) =>
                    setForm({ ...form, enable_signal_filter: e.target.checked })
                  }
                  className="accent-cyan-400"
                />
                Enable High-Pass Noise Filter
              </label>
            </div>
          </div>
        </section>

        {/* Operator Profile & Notification Preferences */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="rounded-lg border border-[#1e2d44] bg-[#0f1724] p-4 space-y-3">
            <h2 className="text-sm font-semibold text-slate-100">
              Operator Profile
            </h2>
            <div className="space-y-3">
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

          <section className="rounded-lg border border-[#1e2d44] bg-[#0f1724] p-4 space-y-3">
            <h2 className="text-sm font-semibold text-slate-100">
              Notification Preferences
            </h2>
            <div className="space-y-2.5 text-xs text-slate-300">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.notify_on_suspicious)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      notify_on_suspicious: e.target.checked,
                    })
                  }
                  className="accent-cyan-400"
                />
                Highlight Suspicious vibration anomaly alerts immediately
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.notify_on_uncertain)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      notify_on_uncertain: e.target.checked,
                    })
                  }
                  className="accent-cyan-400"
                />
                Raise notifications for Uncertain / insufficient-data events
              </label>
            </div>
          </section>
        </div>

        {statusMsg && (
          <div
            className={`rounded-md border px-4 py-2 text-xs flex items-center gap-2 ${
              statusMsg.type === 'success'
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/35 bg-rose-500/10 text-rose-200'
            }`}
          >
            {statusMsg.type === 'success' && (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-md border border-cyan-500/40 bg-cyan-500/15 px-4 py-2 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Configuration'}
          </button>
        </div>
      </form>
    </div>
  )
}

function FieldInput({ label, type = 'text', step, value, onChange }) {
  return (
    <div>
      <label className="block text-[11px] text-slate-400 mb-1">{label}</label>
      <input
        type={type}
        step={step}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-md border border-[#243652] bg-[#0b111d] px-3 py-1.5 text-xs font-mono text-slate-100 focus:border-cyan-400 focus:outline-none"
      />
    </div>
  )
}
