import axios from 'axios'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const detail =
      error.response?.data?.detail ||
      error.response?.data?.message ||
      error.message ||
      'Unable to reach backend service'
    const normalizedError = new Error(
      typeof detail === 'string' ? detail : JSON.stringify(detail)
    )
    normalizedError.status = status
    normalizedError.raw = error
    return Promise.reject(normalizedError)
  }
)

export const api = {
  // System & Health
  getHealth: () => apiClient.get('/health').then((r) => r.data),
  getSettings: () => apiClient.get('/settings').then((r) => r.data),
  updateSettings: (payload) =>
    apiClient.put('/settings', payload).then((r) => r.data),
  triggerDemoTick: (scenario = 'normal') =>
    apiClient
      .post('/demo/simulate-batch', { scenario })
      .then((r) => r.data),
  clearDemoData: () => apiClient.delete('/demo/clear').then((r) => r.data),

  // Sensors
  getSensors: (params = {}) =>
    apiClient.get('/sensors', { params }).then((r) => r.data),
  getSensor: (deviceId) =>
    apiClient.get(`/sensors/${encodeURIComponent(deviceId)}`).then((r) => r.data),
  registerSensor: (payload) =>
    apiClient.post('/sensors/register', payload).then((r) => r.data),
  updateSensor: (deviceId, payload) =>
    apiClient
      .patch(`/sensors/${encodeURIComponent(deviceId)}`, payload)
      .then((r) => r.data),

  // Readings
  getReadings: (params = {}) =>
    apiClient.get('/readings', { params }).then((r) => r.data),
  getLatestReading: (deviceId, params = {}) =>
    apiClient
      .get(`/readings/latest/${encodeURIComponent(deviceId)}`, { params })
      .then((r) => r.data),

  // Alerts
  getAlerts: (params = {}) =>
    apiClient.get('/alerts', { params }).then((r) => r.data),
  updateAlertStatus: (alertId, payload) =>
    apiClient
      .patch(`/alerts/${encodeURIComponent(alertId)}`, payload)
      .then((r) => r.data),

  // Pipelines
  getPipelines: (params = {}) =>
    apiClient.get('/pipelines', { params }).then((r) => r.data),
  createPipeline: (payload) =>
    apiClient.post('/pipelines', payload).then((r) => r.data),

  // Signal Analysis & Baselines
  getAnalysis: (deviceId, params = {}) =>
    apiClient
      .get(`/analysis/${encodeURIComponent(deviceId)}`, { params })
      .then((r) => r.data),
  getBaseline: (deviceId, params = {}) =>
    apiClient
      .get(`/baselines/${encodeURIComponent(deviceId)}`, { params })
      .then((r) => r.data),
  captureBaseline: (deviceId, payload = {}) =>
    apiClient
      .post(`/baselines/${encodeURIComponent(deviceId)}/capture`, payload)
      .then((r) => r.data),
}

export default apiClient
