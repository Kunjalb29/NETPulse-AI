import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'sonner'
import { useAuthStore } from '@/store/auth'
import { AppLayout } from '@/components/layout/AppLayout'
import { LoginPage } from '@/pages/auth/LoginPage'
import { OverviewPage } from '@/pages/overview/OverviewPage'
import { MonitoringPage } from '@/pages/monitoring/MonitoringPage'
import { DevicesPage } from '@/pages/devices/DevicesPage'
import { LiveMetricsPage } from '@/pages/metrics/LiveMetricsPage'
import { FaultDetectionPage } from '@/pages/faults/FaultDetectionPage'
import { IncidentsPage } from '@/pages/incidents/IncidentsPage'
import { AnalyticsPage } from '@/pages/analytics/AnalyticsPage'
import { DataCollectionPage } from '@/pages/collection/DataCollectionPage'
import { SettingsPage } from '@/pages/settings/SettingsPage'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { token } = useAuthStore()
  if (!token) return <Navigate to="/login" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" richColors />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/overview" replace />} />
          <Route path="overview" element={<OverviewPage />} />
          <Route path="monitoring" element={<MonitoringPage />} />
          <Route path="devices" element={<DevicesPage />} />
          <Route path="metrics" element={<LiveMetricsPage />} />
          <Route path="faults" element={<FaultDetectionPage />} />
          <Route path="incidents" element={<IncidentsPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="collection" element={<DataCollectionPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/overview" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
