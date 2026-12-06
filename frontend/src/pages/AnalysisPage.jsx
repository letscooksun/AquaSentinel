import { useCallback, useEffect, useMemo, useState } from 'react'
import { BookmarkCheck, RefreshCw, Sliders } from 'lucide-react'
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
        api
          .getBaseline(activeDeviceId, { data_source: dataSourceMode })
          .catch(() => null),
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
    <div className="space-y-8">
      <div className="pg-sticker-card p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1E293B]">
              Signal Processing &amp; Baseline Analysis
            </h1>
            {isDemoMode && <StatusBadge status="DEMO" />}
          </div>
          <p className="text-xs font-medium text-[#64748B] mt-0.5">
            Explainable time-domain statistics, windowed FFT spectrum, and statistical baseline comparisons.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeDeviceId}
            onChange={(e) => setSelectedDeviceId(e.target.value)}
            className="pg-input px-3 py-2 text-xs font-mono font-bold"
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
            className="pg-input px-3 py-2 text-xs font-mono font-bold"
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
            className="pg-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs min-h-[44px] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" strokeWidth={2.5} />
            Refresh
          </button>

          {activeDeviceId && (
            <button
              type="button"
              onClick={handleCaptureBaseline}
              className="pg-btn-candy inline-flex items-center gap-2 pl-4 pr-2.5 py-2 text-xs min-h-[44px] cursor-pointer"
            >
              <span>Set Normal Baseline</span>
              <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#1E293B] bg-white text-[#1E293B]">
                <BookmarkCheck className="h-3.5 w-3.5" strokeWidth={2.5} />
              </span>
            </button>
          )}
        </div>
      </div>

      {captureMessage && (
        <div className="rounded-2xl border-2 border-[#1E293B] bg-[#34D399]/25 px-4 py-2.5 text-xs font-bold text-[#1E293B] pg-pop-shadow">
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
          <section className="pg-bubble-card border-2 border-[#1E293B] bg-[#1E293B] p-5 text-white shadow-[6px_6px_0px_#8B5CF6] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#CBD5E1]">
                  Analysis Classification:
                </span>
                <StatusBadge status={latest.classification} size="lg" />
              </div>
              <span className="text-xs font-mono font-bold text-[#FBBF24]">
                Window readings: {analysisData.reading_count} • Latest:{' '}
                {formatTimestamp(latest.timestamp)}
              </span>
            </div>
            <p className="text-xs font-medium text-[#1E293B] bg-[#FFFDF5] border-2 border-[#1E293B] rounded-xl p-3.5">
              {latest.anomaly_explanation ||
                'Signal features evaluated against active baseline profile.'}
            </p>
          </section>

          {/* Raw vs Filtered Signal Chart */}
          <section className="pg-sticker-card overflow-hidden">
            <div className="bg-[#8B5CF6] border-b-2 border-[#1E293B] px-5 py-3 text-white flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-extrabold">
                  Raw vs. Filtered Vibration Signal
                </h2>
                <p className="text-xs text-white/90">
                  Unit: {formatUnitLabel(latest.signal_unit)} •{' '}
                  {latest.filter_applied
                    ? `Filter: ${latest.filter_applied}`
                    : 'Filtering disabled or bypassed'}
                </p>
              </div>
              <label className="inline-flex items-center gap-2 rounded-full border-2 border-[#1E293B] bg-white px-3.5 py-1.5 text-xs font-bold text-[#1E293B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={showFiltered}
                  onChange={(e) => setShowFiltered(e.target.checked)}
                  className="accent-[#8B5CF6] h-4 w-4"
                />
                Overlay Filtered Signal
              </label>
            </div>
            <div className="p-4">
              <div className="h-64 rounded-xl border-2 border-[#E2E8F0] bg-[#FFFDF5] p-2">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={waveformChartData}>
                    <CartesianGrid stroke="#CBD5E1" strokeDasharray="4 4" />
                    <XAxis
                      dataKey="timeMs"
                      stroke="#64748B"
                      tick={{ fontSize: 10, fill: '#1E293B', fontWeight: 600 }}
                      unit=" ms"
                    />
                    <YAxis
                      stroke="#64748B"
                      tick={{ fontSize: 10, fill: '#1E293B', fontWeight: 600 }}
                      width={52}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '2px solid #1E293B',
                        borderRadius: '12px',
                        boxShadow: '4px 4px 0px #1E293B',
                        fontSize: '11px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />
                    <Line
                      type="monotone"
                      dataKey="raw"
                      name="Raw Signal"
                      stroke="#94A3B8"
                      strokeWidth={1.6}
                      dot={false}
                      isAnimationActive={false}
                    />
                    {showFiltered && latest.filtered_samples?.length > 0 && (
                      <Line
                        type="monotone"
                        dataKey="filtered"
                        name="Filtered Signal"
                        stroke="#8B5CF6"
                        strokeWidth={2.5}
                        dot={false}
                        isAnimationActive={false}
                      />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* FFT Spectrum + Baseline Comparison */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="pg-sticker-featured overflow-hidden">
              <div className="bg-[#F472B6] border-b-2 border-[#1E293B] px-5 py-3 text-white">
                <h2 className="font-display text-lg font-extrabold">
                  FFT Frequency Spectrum (Hann Windowed)
                </h2>
                <p className="text-xs text-white/95">
                  Dominant peak:{' '}
                  <span className="font-mono font-bold bg-[#1E293B] text-[#FBBF24] px-2 py-0.5 rounded-full">
                    {formatMetric(latest.features?.dominant_frequency_hz, 2)} Hz
                  </span>{' '}
                  • Centroid:{' '}
                  <span className="font-mono font-bold">
                    {formatMetric(latest.features?.spectral_centroid_hz, 2)} Hz
                  </span>
                </p>
              </div>
              <div className="p-4">
                {fftChartData.length === 0 ? (
                  <EmptyState
                    title="FFT unavailable"
                    description="Insufficient samples for FFT calculation."
                  />
                ) : (
                  <div className="h-60 rounded-xl border-2 border-[#E2E8F0] bg-[#FFFDF5] p-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={fftChartData}>
                        <CartesianGrid stroke="#CBD5E1" strokeDasharray="4 4" />
                        <XAxis
                          dataKey="freqHz"
                          stroke="#64748B"
                          tick={{ fontSize: 10, fill: '#1E293B', fontWeight: 600 }}
                          unit=" Hz"
                        />
                        <YAxis
                          stroke="#64748B"
                          tick={{ fontSize: 10, fill: '#1E293B', fontWeight: 600 }}
                          width={50}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#FFFFFF',
                            border: '2px solid #1E293B',
                            borderRadius: '12px',
                            boxShadow: '4px 4px 0px #1E293B',
                            fontSize: '11px',
                          }}
                        />
                        <Bar
                          dataKey="magnitude"
                          name="Magnitude"
                          fill="#F472B6"
                          radius={[4, 4, 0, 0]}
                          isAnimationActive={false}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </section>

            {/* Statistical Measurements & Baseline Comparison */}
            <section className="pg-sticker-card overflow-hidden">
              <div className="bg-[#34D399] border-b-2 border-[#1E293B] px-5 py-3 text-[#1E293B]">
                <h2 className="font-display text-lg font-extrabold">
                  Statistical Metrics &amp; Baseline Comparison
                </h2>
                <p className="text-xs font-medium text-[#1E293B]/80">
                  {baselineData
                    ? `Baseline captured ${formatTimestamp(
                        baselineData.updated_at || baselineData.created_at
                      )}`
                    : 'No established normal baseline for this device yet'}
                </p>
              </div>

              <div className="p-4 grid grid-cols-2 gap-3 text-xs">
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
    <div className="rounded-xl border-2 border-[#1E293B] bg-[#FFFDF5] p-3 shadow-[3px_3px_0px_#E2E8F0]">
      <div className="text-[11px] font-bold uppercase tracking-wide text-[#64748B]">
        {label}
      </div>
      <div className="font-display text-lg font-extrabold text-[#1E293B] tabular-nums mt-0.5">
        {value}
      </div>
      {baseline && (
        <div className="text-[11px] font-mono font-bold bg-[#FBBF24] border border-[#1E293B] px-2 py-0.5 rounded-full inline-block mt-1">
          {baseline}
        </div>
      )}
    </div>
  )
}
