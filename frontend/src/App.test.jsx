import { act, render, screen, waitFor } from '@testing-library/react'
import { vi } from 'vitest'
import App from './App'
import { api } from './services/api'

vi.mock('./services/api', () => ({
  api: {
    getHealth: vi.fn(),
    getSettings: vi.fn(),
    getSensors: vi.fn(),
    getPipelines: vi.fn(),
    getReadings: vi.fn(),
    getAlerts: vi.fn(),
    updateSettings: vi.fn(),
    triggerDemoTick: vi.fn(),
    clearDemoData: vi.fn(),
    updateAlertStatus: vi.fn(),
    registerSensor: vi.fn(),
  },
}))

class MockWebSocket {
  static instances = []
  static OPEN = 1
  static CONNECTING = 0

  constructor(url) {
    this.url = url
    this.readyState = MockWebSocket.OPEN
    this.onopen = null
    this.onmessage = null
    this.onerror = null
    this.onclose = null
    MockWebSocket.instances.push(this)
    setTimeout(() => {
      this.onopen?.()
    }, 0)
  }
  send() {}
  close() {}
}

describe('AquaSentinel Frontend Integration Tests', () => {
  beforeEach(() => {
    MockWebSocket.instances = []
    global.WebSocket = MockWebSocket
    vi.clearAllMocks()
  })

  it('renders loading state initially before API resolves', async () => {
    api.getHealth.mockImplementation(() => new Promise(() => {}))
    api.getSettings.mockImplementation(() => new Promise(() => {}))

    render(<App />)
    expect(
      screen.getByText(/Initializing AquaSentinel monitoring overview/i)
    ).toBeInTheDocument()
  })

  it('renders backend error state when API fails', async () => {
    api.getHealth.mockRejectedValue(new Error('Connection refused'))
    api.getSettings.mockRejectedValue(new Error('Connection refused'))

    render(<App />)
    await waitFor(() => {
      expect(screen.getByText(/Backend error: Connection refused/i)).toBeInTheDocument()
    })
  })

  it('renders API data, visibly labels DEMO DATA mode, and updates via WebSocket', async () => {
    api.getHealth.mockResolvedValue({
      status: 'ok',
      database_dialect: 'sqlite',
      data_source_mode: 'demo',
      heartbeat_timeout_seconds: 30,
    })
    api.getSettings.mockResolvedValue({
      data_source_mode: 'demo',
      heartbeat_timeout_seconds: 30,
    })
    api.getSensors.mockResolvedValue([
      {
        device_id: 'DEMO-AS-01',
        name: 'Simulated Piezo Node (DEMO)',
        pipeline_id: 'DEMO-PIPE-01',
        is_online: true,
        is_stale: false,
        data_source: 'demo',
        last_rms: 11.25,
      },
    ])
    api.getPipelines.mockResolvedValue([
      {
        pipeline_id: 'DEMO-PIPE-01',
        name: 'Simulated Sector B Main (DEMO)',
        material: 'Ductile Iron',
        sensor_count: 1,
        monitoring_status: 'NORMAL',
        data_source: 'demo',
      },
    ])
    api.getReadings.mockResolvedValue([
      {
        id: 1,
        device_id: 'DEMO-AS-01',
        pipeline_id: 'DEMO-PIPE-01',
        timestamp: '2026-12-06T12:00:00Z',
        received_at: '2026-12-06T12:00:01Z',
        sampling_rate: 1000,
        sample_count: 256,
        signal_unit: 'raw_adc_counts',
        is_calibrated: false,
        raw_samples: [2048, 2050, 2046],
        features: { rms: 11.25, peak_amplitude: 16.0 },
        fft_spectrum: [],
        baseline_comparison: { has_baseline: true },
        classification: 'NORMAL',
        anomaly_explanation: 'Within bounds',
        data_source: 'demo',
      },
    ])
    api.getAlerts.mockResolvedValue([])

    render(<App />)

    await waitFor(() => {
      expect(screen.getByText(/DEMO DATA MODE/i)).toBeInTheDocument()
      expect(screen.getAllByText(/11\.2500/).length).toBeGreaterThanOrEqual(1)
    })

    // Simulate incoming WebSocket push with a SUSPICIOUS demo event
    await waitFor(() => {
      expect(MockWebSocket.instances.length).toBeGreaterThan(0)
    })
    const ws = MockWebSocket.instances[0]
    await act(async () => {
      ws.onmessage({
        data: JSON.stringify({
          event: 'reading_processed',
          data: {
            id: 2,
            device_id: 'DEMO-AS-01',
            pipeline_id: 'DEMO-PIPE-01',
            timestamp: '2026-12-06T12:01:00Z',
            received_at: '2026-12-06T12:01:01Z',
            sampling_rate: 1000,
            sample_count: 256,
            signal_unit: 'raw_adc_counts',
            is_calibrated: false,
            raw_samples: [2048, 2120, 1980],
            features: { rms: 48.75, peak_amplitude: 80.0 },
            fft_spectrum: [],
            baseline_comparison: { has_baseline: true },
            classification: 'SUSPICIOUS',
            anomaly_explanation: 'RMS ratio 4.33x >= configured 2.20x',
            data_source: 'demo',
          },
          alert: {
            id: 99,
            device_id: 'DEMO-AS-01',
            pipeline_id: 'DEMO-PIPE-01',
            detected_at: '2026-12-06T12:01:01Z',
            severity: 'high',
            classification: 'SUSPICIOUS',
            observed_anomaly: 'RMS ratio 4.33x',
            reason: 'RMS ratio 4.33x >= configured 2.20x',
            investigation_status: 'Suspicious',
            acknowledged: false,
            data_source: 'demo',
          },
        }),
      })
    })

    await waitFor(() => {
      expect(screen.getAllByText(/48\.7500/).length).toBeGreaterThanOrEqual(1)
      expect(
        screen.getAllByText(/RMS ratio 4\.33x >= configured 2\.20x/i).length
      ).toBeGreaterThanOrEqual(1)
    })
  })
})
