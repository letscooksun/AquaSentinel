import { useCallback, useEffect, useMemo, useState } from 'react'
import { Sliders, BookmarkCheck, RefreshCw } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useMonitoring } from '../context/MonitoringContext'
import { api } from '../services/api'
import { StatusBadge } from '../components/StatusBadge'
import { EmptyState } from '../components/EmptyState'
import { LoadingState } from '../components/LoadingState'
import {
  formatMetric,
  formatTimestamp,
  formatUnitLabel,
} from '../utils/formatters'

const TIME_WINDOWS = [
  { value: '15m', label: 'Last 15 min' },
  { value: '1h', label: 'Last 1 hour' },
  { value: '6h', label: 'Last 6 hours' },
  { value: '24h', label: 'Last 24 hours' },
  { value: 'all', label: 'All History' },
]

export function AnalysisPage() {
  const {
    sensors,
    selectedDeviceId,
    setSelectedDeviceId,
    dataSourceMode,
    isDemoMode,
  } = useMonitoring()

  const activeDeviceId = selectedDeviceId || sensors[0]?.device_id || ''
  const [windowRange, setWindowRange] = useState('24h')
  const [analysisData, setAnalysisData] = useState(null)
  const [baselineData, setBaselineData] = useState(null)
  const [showFiltered, setShowFiltered] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [captureMessage, setCaptureMessage] = useState(null)

  const loadAnalysis = useCallback(async () => {
    if (!activeDeviceId) return
    setLoading(true)
    setError(null)
    try {
      const [analysisRes, baselineRes] = await Promise.all([
        api.getAnalysis(activeDeviceId, {
          window: windowRange,
          data_source: dataSourceMode,
        }),
        api.getBaseline(activeDeviceId, { data_source: dataSourceMode }).catch(() => null),
      ])
      setAnalysisData(analysisRes)
      setBaselineData(baselineRes)
    } catch (err) {
      setError(err.message || 'Failed to load signal analysis')
      setAnalysisData(null)
    } finally {
      setLoading(false)
    }
  }, [activeDeviceId, dataSourceMode, windowRange])

  useEffect(() => {
    loadAnalysis()
  }, [loadAnalysis])

  const handleCaptureBaseline = async () => {
    if (!activeDeviceId) return
    setCaptureMessage(null)
    try {
      const res = await api.captureBaseline(activeDeviceId, {
        data_source: dataSourceMode,
      })
      setBaselineData(res)
      setCaptureMessage('Normal baseline profile updated from selected window.')
      await loadAnalysis()
    } catch (err) {
      setCaptureMessage(`Baseline capture failed: ${err.message}`)
    }
  }

  const latest = analysisData?.latest_reading || null

  const waveformChartData = useMemo(() => {
    if (!latest?.raw_samples) return []
    const raw = latest.raw_samples || []
    const filtered = latest.filtered_samples || []
    const sr = latest.sampling_rate || 1000
    return raw.map((val, idx) => ({
      timeMs: Number(((idx / sr) * 1000).toFixed(2)),
      raw: Number(val),
      filtered:
        filtered[idx] !== undefined ? Number(filtered[idx]) : undefined,
    }))
  }, [latest])

  const fftChartData = useMemo(() => {
    if (!latest?.fft_spectrum) return []
    return latest.fft_spectrum.slice(0, 64).map((bin) => ({
      freqHz: Number(Number(bin.freq_hz).toFixed(1)),
      magnitude: Number(bin.magnitude),
    }))
  }, [latest])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold text-slate-100">
              Signal Processing &amp; Baseline Analysis
            </h1>
            {isDemoMode && <StatusBadge status="DEMO" />}
          </div>
          <p className="text-xs text-slate-400">
            Explainable time-domain statistics, windowed FFT spectrum, and statistical baseline comparisons.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeDeviceId}
            onChange={(e) => setSelectedDeviceId(e.target.value)}
            className="rounded-md border border-[#263854] bg-[#0f1724] px-3 py-1.5 text-xs font-mono text-slate-100 focus:border-cyan-400 focus:outline-none"
          >
            {sensors.length === 0 ? (
              <option value="">No sensors</option>
            ) : (
              sensors.map((s) => (
                <option key={s.device_id} value={s.device_id}>
                  {s.device_id} — {s.name}
                </option>
              ))
            )}
          </select>

          <select
            value={windowRange}
            onChange={(e) => setWindowRange(e.target.value)}
            className="rounded-md border border-[#263854] bg-[#0f1724] px-3 py-1.5 text-xs font-mono text-slate-100 focus:border-cyan-400 focus:outline-none"
          >
            {TIME_WINDOWS.map((w) => (
              <option key={w.value} value={w.value}>
                {w.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={loadAnalysis}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#263854] bg-[#0f1724] px-3 py-1.5 text-xs text-slate-200 hover:bg-[#152033] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5 text-cyan-400" />
            Refresh
          </button>

          {activeDeviceId && (
            <button
              type="button"
              onClick={handleCaptureBaseline}
              className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
            >
              <BookmarkCheck className="h-3.5 w-3.5" />
              Set Normal Baseline
            </button>
          )}
        </div>
      </div>

      {captureMessage && (
        <div className="rounded-md border border-cyan-500/35 bg-cyan-950/30 px-4 py-2 text-xs text-cyan-200">
          {captureMessage}
        </div>
      )}

      {!activeDeviceId ? (
        <EmptyState
          icon={Sliders}
          title="No sensor available for analysis"
          description="Register a sensor or activate Demo Mode to inspect waveforms and FFT spectra."
        />
      ) : loading ? (
        <LoadingState label="Computing signal analysis & baseline comparison..." />
      ) : error ? (
        <EmptyState
          icon={Sliders}
          title="Signal analysis unavailable"
          description={error}
        />
      ) : !latest ? (
        <EmptyState
          icon={Sliders}
          title="No readings in selected time window"
          description="Adjust the historical time window or ingest a sensor batch for this device."
        />
      ) : (
        <>
          {/* Classification & Explainability */}
          <section className="rounded-lg border border-[#1e2d44] bg-[#0f1724] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
                  Analysis Classification:
                </span>
                <StatusBadge status={latest.classification} size="lg" />
              </div>
              <span className="text-xs font-mono text-slate-400">
                Window readings: {analysisData.reading_count} • Latest:{' '}
                {formatTimestamp(latest.timestamp)}
              </span>
            </div>
            <p className="text-xs text-slate-200 bg-[#0b111d] border border-[#1e2d44] rounded p-3">
              {latest.anomaly_explanation ||
                'Signal features evaluated against active baseline profile.'}
            </p>
          </section>

          {/* Raw vs Filtered Signal Chart */}
          <section className="rounded-lg border border-[#1e2d44] bg-[#0f1724] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  Raw vs. Filtered Vibration Signal
                </h2>
                <p className="text-xs text-slate-400">
                  Unit: {formatUnitLabel(latest.signal_unit)} •{' '}
                  {latest.filter_applied
                    ? `Filter: ${latest.filter_applied}`
                    : 'Filtering disabled or bypassed'}
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showFiltered}
                  onChange={(e) => setShowFiltered(e.target.checked)}
                  className="accent-cyan-400"
                />
                Overlay Filtered Signal
              </label>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={waveformChartData}>
                  <CartesianGrid stroke="#1e2d44" strokeDasharray="3 3" />
                  <XAxis
                    dataKey="timeMs"
                    stroke="#64748b"
                    tick={{ fontSize: 10, fill: '#94a3b8' }}
                    unit=" ms"
                  />
                  <YAxis
                    stroke="#64748b"
                    tick={{ fontSize: 10, fill: '#94a3b8' }}
                    width={52}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0b111d',
                      borderColor: '#2b3f5e',
                      fontSize: '11px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Line
                    type="monotone"
                    dataKey="raw"
                    name="Raw Signal"
                    stroke="#64748b"
                    strokeWidth={1.4}
                    dot={false}
                    isAnimationActive={false}
                  />
                  {showFiltered && latest.filtered_samples?.length > 0 && (
                    <Line
                      type="monotone"
                      dataKey="filtered"
                      name="Filtered Signal"
                      stroke="#22d3ee"
                      strokeWidth={1.8}
                      dot={false}
                      isAnimationActive={false}
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* FFT Spectrum + Baseline Comparison */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <section className="rounded-lg border border-[#1e2d44] bg-[#0f1724] p-4">
              <div className="mb-3">
                <h2 className="text-sm font-semibold text-slate-100">
                  FFT Frequency Spectrum (Hann Windowed)
                </h2>
                <p className="text-xs text-slate-400">
                  Dominant peak:{' '}
                  <span className="font-mono text-cyan-300">
                    {formatMetric(latest.features?.dominant_frequency_hz, 2)} Hz
                  </span>{' '}
                  • Spectral centroid:{' '}
                  <span className="font-mono text-slate-200">
                    {formatMetric(latest.features?.spectral_centroid_hz, 2)} Hz
                  </span>
                </p>
              </div>
              {fftChartData.length === 0 ? (
                <EmptyState
                  title="FFT unavailable"
                  description="Insufficient samples for FFT calculation."
                />
              ) : (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={fftChartData}>
                      <CartesianGrid stroke="#1e2d44" strokeDasharray="3 3" />
                      <XAxis
                        dataKey="freqHz"
                        stroke="#64748b"
                        tick={{ fontSize: 10, fill: '#94a3b8' }}
                        unit=" Hz"
                      />
                      <YAxis
                        stroke="#64748b"
                        tick={{ fontSize: 10, fill: '#94a3b8' }}
                        width={50}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0b111d',
                          borderColor: '#2b3f5e',
                          fontSize: '11px',
                        }}
                      />
                      <Bar
                        dataKey="magnitude"
                        name="Magnitude"
                        fill="#22d3ee"
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            {/* Statistical Measurements & Baseline Comparison */}
            <section className="rounded-lg border border-[#1e2d44] bg-[#0f1724] p-4 space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  Statistical Metrics &amp; Baseline Comparison
                </h2>
                <p className="text-xs text-slate-400">
                  {baselineData
                    ? `Baseline captured ${formatTimestamp(
                        baselineData.updated_at || baselineData.created_at
                      )}`
                    : 'No established normal baseline for this device yet'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <MetricBox
                  label="Mean"
                  value={formatMetric(latest.features?.mean, 4)}
                />
                <MetricBox
                  label="RMS"
                  value={formatMetric(latest.features?.rms, 4)}
                  baseline={
                    baselineData
                      ? `Base: ${formatMetric(baselineData.baseline_rms, 4)}`
                      : null
                  }
                />
                <MetricBox
                  label="Std Deviation"
                  value={formatMetric(latest.features?.std_dev, 4)}
                  baseline={
                    baselineData
                      ? `Base: ${formatMetric(baselineData.baseline_std, 4)}`
                      : null
                  }
                />
                <MetricBox
                  label="Peak Amplitude"
                  value={formatMetric(latest.features?.peak_amplitude, 4)}
                  baseline={
                    baselineData
                      ? `Base: ${formatMetric(baselineData.baseline_peak, 4)}`
                      : null
                  }
                />
                <MetricBox
                  label="Peak-to-Peak"
                  value={formatMetric(latest.features?.peak_to_peak, 4)}
                />
                <MetricBox
                  label="RMS Ratio / Z-Score"
                  value={`${formatMetric(
                    latest.baseline_comparison?.rms_ratio,
                    2
                  )}x / ${formatMetric(
                    latest.baseline_comparison?.rms_zscore,
                    2
                  )}σ`}
                />
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  )
}

function MetricBox({ label, value, baseline }) {
  return (
    <div className="rounded border border-[#1e2d44] bg-[#0b111d] p-2.5">
      <div className="text-[11px] text-slate-400">{label}</div>
      <div className="text-sm font-mono font-semibold text-slate-100 tabular-nums mt-0.5">
        {value}
      </div>
      {baseline && (
        <div className="text-[11px] font-mono text-cyan-400/90 mt-0.5">
          {baseline}
        </div>
      )}
    </div>
  )
}
