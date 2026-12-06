import { useMemo } from 'react'
import { Activity, Clock, Cpu, Radio } from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useMonitoring } from '../context/MonitoringContext'
import { StatusBadge } from '../components/StatusBadge'
import { StatCard } from '../components/StatCard'
import { EmptyState } from '../components/EmptyState'
import {
  formatMetric,
  formatRelativeAge,
  formatShortTime,
  formatTimestamp,
  formatUnitLabel,
} from '../utils/formatters'

export function LiveMonitoringPage() {
  const {
    sensors,
    pipelines,
    readings,
    latestByDevice,
    selectedDeviceId,
    setSelectedDeviceId,
    isDemoMode,
  } = useMonitoring()

  const activeDeviceId = selectedDeviceId || sensors[0]?.device_id || ''

  const selectedSensor = useMemo(
    () => sensors.find((s) => s.device_id === activeDeviceId) || null,
    [activeDeviceId, sensors]
  )

  const associatedPipeline = useMemo(
    () =>
      pipelines.find((p) => p.pipeline_id === selectedSensor?.pipeline_id) ||
      null,
    [pipelines, selectedSensor]
  )

  const deviceReadings = useMemo(
    () => readings.filter((r) => r.device_id === activeDeviceId),
    [activeDeviceId, readings]
  )

  const latestReading =
    latestByDevice[activeDeviceId] || deviceReadings[0] || null

  const waveformData = useMemo(() => {
    const samples = latestReading?.raw_samples || []
    const sr = latestReading?.sampling_rate || 1000
    return samples.map((val, idx) => ({
      index: idx,
      timeMs: Number(((idx / sr) * 1000).toFixed(2)),
      amplitude: Number(val),
    }))
  }, [latestReading])

  const fftData = useMemo(() => {
    const spectrum = latestReading?.fft_spectrum || []
    return spectrum.slice(0, 64).map((bin) => ({
      freqHz: Number(Number(bin.freq_hz).toFixed(1)),
      magnitude: Number(bin.magnitude),
    }))
  }, [latestReading])

  const historySeries = useMemo(
    () =>
      [...deviceReadings]
        .slice(0, 25)
        .reverse()
        .map((r) => ({
          time: formatShortTime(r.timestamp),
          rms: Number(r.features?.rms ?? 0),
          peakToPeak: Number(r.features?.peak_to_peak ?? 0),
        })),
    [deviceReadings]
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold text-slate-100">
              Live Sensor Monitoring
            </h1>
            {isDemoMode && <StatusBadge status="DEMO" />}
          </div>
          <p className="text-xs text-slate-400">
            Real-time waveform, FFT spectrum, and sampling telemetry updated via WebSocket.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="live-device-select"
            className="text-xs font-mono text-slate-400"
          >
            Sensor:
          </label>
          <select
            id="live-device-select"
            value={activeDeviceId}
            onChange={(e) => setSelectedDeviceId(e.target.value)}
            className="rounded-md border border-[#263854] bg-[#0f1724] px-3 py-1.5 text-xs font-mono text-slate-100 focus:border-cyan-400 focus:outline-none"
          >
            {sensors.length === 0 ? (
              <option value="">No registered sensors</option>
            ) : (
              sensors.map((s) => (
                <option key={s.device_id} value={s.device_id}>
                  {s.device_id} — {s.name}
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      {!selectedSensor ? (
        <EmptyState
          icon={Cpu}
          title="No active sensor selected"
          description="Register an ESP32 sensor on the Sensor Management page or enable Demo Mode in Settings."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              title="Sensor Connection"
              value={
                selectedSensor.is_online
                  ? 'ONLINE'
                  : selectedSensor.is_stale
                  ? 'STALE'
                  : 'OFFLINE'
              }
              badge={
                <StatusBadge
                  status={
                    selectedSensor.is_online
                      ? 'ONLINE'
                      : selectedSensor.is_stale
                      ? 'STALE'
                      : 'OFFLINE'
                  }
                />
              }
              subtitle={`Last data: ${formatRelativeAge(
                selectedSensor.last_seen_at
              )}`}
              icon={Cpu}
            />

            <StatCard
              title="Pipeline & Condition"
              value={latestReading?.classification || 'UNCERTAIN'}
              badge={
                <StatusBadge
                  status={latestReading?.classification || 'UNCERTAIN'}
                />
              }
              subtitle={
                associatedPipeline
                  ? `${associatedPipeline.pipeline_id} (${associatedPipeline.material})`
                  : selectedSensor.pipeline_id
              }
              icon={Radio}
            />

            <StatCard
              title="Signal Amplitude (RMS)"
              value={formatMetric(latestReading?.features?.rms, 4)}
              subtitle={
                latestReading
                  ? `Peak: ${formatMetric(
                      latestReading.features?.peak_amplitude,
                      4
                    )} • ${formatUnitLabel(latestReading.signal_unit)}`
                  : 'No batch received yet'
              }
              icon={Activity}
              accent="cyan"
            />

            <StatCard
              title="Sampling Info"
              value={
                latestReading?.sampling_rate
                  ? `${latestReading.sampling_rate} Hz`
                  : `${selectedSensor.sampling_rate_hz || '—'} Hz`
              }
              subtitle={
                latestReading
                  ? `${latestReading.sample_count} samples • Dom: ${formatMetric(
                      latestReading.features?.dominant_frequency_hz,
                      1
                    )} Hz`
                  : 'Awaiting sample batch'
              }
              icon={Clock}
            />
          </div>

          {latestReading && (
            <div className="rounded-lg border border-[#1e2d44] bg-[#0f1724] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-400">
                Last batch timestamp:{' '}
                <span className="font-mono text-slate-200">
                  {formatTimestamp(latestReading.timestamp)}
                </span>
              </span>
              <span className="text-slate-400">
                Ingested at:{' '}
                <span className="font-mono text-slate-200">
                  {formatTimestamp(latestReading.received_at)}
                </span>
              </span>
            </div>
          )}

          {!latestReading ? (
            <EmptyState
              title={`Waiting for telemetry from ${selectedSensor.device_id}`}
              description="No vibration batches have been received for this sensor yet."
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Live Waveform */}
              <section className="rounded-lg border border-[#1e2d44] bg-[#0f1724] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-100">
                      Latest Batch Waveform
                    </h2>
                    <p className="text-xs text-slate-400">
                      Time-domain piezoelectric signal ({formatUnitLabel(latestReading.signal_unit)})
                    </p>
                  </div>
                  {isDemoMode && <StatusBadge status="DEMO" />}
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={waveformData}>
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
                      <Line
                        type="monotone"
                        dataKey="amplitude"
                        name="Signal"
                        stroke="#22d3ee"
                        strokeWidth={1.6}
                        dot={false}
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </section>

              {/* FFT Frequency Analysis */}
              <section className="rounded-lg border border-[#1e2d44] bg-[#0f1724] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-100">
                      Frequency Spectrum (FFT)
                    </h2>
                    <p className="text-xs text-slate-400">
                      Dominant frequency:{' '}
                      <span className="font-mono text-cyan-300">
                        {formatMetric(
                          latestReading.features?.dominant_frequency_hz,
                          2
                        )}{' '}
                        Hz
                      </span>
                    </p>
                  </div>
                  {isDemoMode && <StatusBadge status="DEMO" />}
                </div>
                {fftData.length === 0 ? (
                  <EmptyState
                    title="Insufficient samples for FFT"
                    description="Batch sample count was below the minimum FFT window requirement."
                  />
                ) : (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={fftData}>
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
                          width={52}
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
                          name="FFT Magnitude"
                          fill="#38bdf8"
                          isAnimationActive={false}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </section>

              {/* Time-Series RMS History */}
              <section className="lg:col-span-2 rounded-lg border border-[#1e2d44] bg-[#0f1724] p-4">
                <div className="mb-3">
                  <h2 className="text-sm font-semibold text-slate-100">
                    Time-Series Vibration History ({selectedSensor.device_id})
                  </h2>
                  <p className="text-xs text-slate-400">
                    Batch-by-batch RMS and Peak-to-Peak amplitude progression
                  </p>
                </div>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={historySeries}>
                      <CartesianGrid stroke="#1e2d44" strokeDasharray="3 3" />
                      <XAxis
                        dataKey="time"
                        stroke="#64748b"
                        tick={{ fontSize: 11, fill: '#94a3b8' }}
                      />
                      <YAxis
                        stroke="#64748b"
                        tick={{ fontSize: 11, fill: '#94a3b8' }}
                        width={52}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0b111d',
                          borderColor: '#2b3f5e',
                          fontSize: '11px',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="rms"
                        name="RMS"
                        stroke="#22d3ee"
                        fill="#22d3ee"
                        fillOpacity={0.15}
                        isAnimationActive={false}
                      />
                      <Area
                        type="monotone"
                        dataKey="peakToPeak"
                        name="Peak-to-Peak"
                        stroke="#f59e0b"
                        fill="#f59e0b"
                        fillOpacity={0.08}
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </section>
            </div>
          )}
        </>
      )}
    </div>
  )
}
