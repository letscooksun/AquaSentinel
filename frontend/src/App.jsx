import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MonitoringProvider } from './context/MonitoringContext'
import { DashboardLayout } from './layouts/DashboardLayout'
import { DashboardPage } from './pages/DashboardPage'
import { LiveMonitoringPage } from './pages/LiveMonitoringPage'
import { AlertsPage } from './pages/AlertsPage'
import { SensorsPage } from './pages/SensorsPage'
import { AnalysisPage } from './pages/AnalysisPage'
import { PipelinesPage } from './pages/PipelinesPage'
import { SettingsPage } from './pages/SettingsPage'

export function App() {
  return (
    <MonitoringProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<DashboardLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/live" element={<LiveMonitoringPage />} />
            <Route path="/alerts" element={<AlertsPage />} />
            <Route path="/sensors" element={<SensorsPage />} />
            <Route path="/analysis" element={<AnalysisPage />} />
            <Route path="/pipelines" element={<PipelinesPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </MonitoringProvider>
  )
}

export default App
