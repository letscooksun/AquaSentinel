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
    <div className="space-y-8">
      <div className="pg-sticker-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1E293B]">
              Live Sensor Monitoring
            </h1>
            {isDemoMode && <StatusBadge status="DEMO" />}
          </div>
          <p className="text-xs font-medium text-[#64748B] mt-0.5">
            Real-time waveform, FFT spectrum, and sampling telemetry updated via WebSocket.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="live-device-select"
            className="text-xs font-bold uppercase tracking-wide text-[#64748B]"
          >
            Sensor:
          </label>
          <select
            id="live-device-select"
            value={activeDeviceId}
            onChange={(e) => setSelectedDeviceId(e.target.value)}
            className="pg-input px-3 py-2 text-xs font-mono font-bold"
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
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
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
              accent="good"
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
              accent="cyan"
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
              accent="warning"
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
            <div className="rounded-full border-2 border-[#1E293B] bg-[#1E293B] text-white px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs pg-pop-shadow">
              <span className="text-[#CBD5E1]">
                Last batch timestamp:{' '}
                <span className="font-mono font-bold text-[#FBBF24]">
                  {formatTimestamp(latestReading.timestamp)}
                </span>
              </span>
              <span className="text-[#CBD5E1]">
                Ingested at:{' '}
                <span className="font-mono font-bold text-[#34D399]">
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
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Live Waveform */}
              <section className="pg-sticker-card overflow-hidden">
                <div className="bg-[#8B5CF6] border-b-2 border-[#1E293B] px-5 py-3 flex items-center justify-between text-white">
                  <div>
                    <h2 className="font-display text-lg font-extrabold">
                      Latest Batch Waveform
                    </h2>
                    <p className="text-[11px] text-white/90">
                      {formatUnitLabel(latestReading.signal_unit)}
                    </p>
                  </div>
                  {isDemoMode && <StatusBadge status="DEMO" />}
                </div>
                <div className="p-4">
                  <div className="h-64 rounded-xl border-2 border-[#E2E8F0] bg-[#FFFDF5] p-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={waveformData}>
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
                        <Line
                          type="monotone"
                          dataKey="amplitude"
                          name="Signal"
                          stroke="#8B5CF6"
                          strokeWidth={2.5}
                          dot={false}
                          isAnimationActive={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </section>

              {/* FFT Frequency Analysis */}
              <section className="pg-sticker-featured overflow-hidden">
                <div className="bg-[#F472B6] border-b-2 border-[#1E293B] px-5 py-3 flex items-center justify-between text-white">
                  <div>
                    <h2 className="font-display text-lg font-extrabold">
                      Frequency Spectrum (FFT)
                    </h2>
                    <p className="text-[11px] text-white/95">
                      Dominant:{' '}
                      <span className="font-mono font-bold bg-[#1E293B] text-[#FBBF24] px-2 py-0.5 rounded-full">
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
                <div className="p-4">
                  {fftData.length === 0 ? (
                    <EmptyState
                      title="Insufficient samples for FFT"
                      description="Batch sample count was below the minimum FFT window requirement."
                    />
                  ) : (
                    <div className="h-64 rounded-xl border-2 border-[#E2E8F0] bg-[#FFFDF5] p-2">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={fftData}>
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
                          <Bar
                            dataKey="magnitude"
                            name="FFT Magnitude"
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

              {/* Time-Series RMS History */}
              <section className="lg:col-span-2 pg-sticker-card overflow-hidden">
                <div className="bg-[#FBBF24] border-b-2 border-[#1E293B] px-5 py-3">
                  <h2 className="font-display text-lg font-extrabold text-[#1E293B]">
                    Time-Series Vibration History ({selectedSensor.device_id})
                  </h2>
                  <p className="text-xs font-medium text-[#1E293B]/80">
                    Batch-by-batch RMS and Peak-to-Peak amplitude progression
                  </p>
                </div>
                <div className="p-4">
                  <div className="h-56 rounded-xl border-2 border-[#E2E8F0] bg-[#FFFDF5] p-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={historySeries}>
                        <CartesianGrid stroke="#CBD5E1" strokeDasharray="4 4" />
                        <XAxis
                          dataKey="time"
                          stroke="#64748B"
                          tick={{ fontSize: 11, fill: '#1E293B', fontWeight: 600 }}
                        />
                        <YAxis
                          stroke="#64748B"
                          tick={{ fontSize: 11, fill: '#1E293B', fontWeight: 600 }}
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
                        <Area
                          type="monotone"
                          dataKey="rms"
                          name="RMS"
                          stroke="#8B5CF6"
                          strokeWidth={2.5}
                          fill="#8B5CF6"
                          fillOpacity={0.2}
                          isAnimationActive={false}
                        />
                        <Area
                          type="monotone"
                          dataKey="peakToPeak"
                          name="Peak-to-Peak"
                          stroke="#34D399"
                          strokeWidth={2}
                          fill="#34D399"
                          fillOpacity={0.2}
                          isAnimationActive={false}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </section>
            </div>
          )}
        </>
      )}
    </div>
  )
}
