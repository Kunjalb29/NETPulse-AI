import axios from 'axios'
import { useAuthStore } from '@/store/auth'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isLoginReq = err.config?.url?.includes('/auth/login')
    if (err.response?.status === 401 && !isLoginReq) {
      useAuthStore.getState().logout()
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

// Auth
export const login = async (email: string, password: string) => {
  const r = await api.post('/auth/login', { email, password })
  if (typeof r.data === 'string' || !r.data?.access_token) {
    throw {
      response: {
        data: {
          detail: 'Backend API not reachable. Set VITE_API_URL in Vercel to your FastAPI backend URL.',
        },
      },
    }
  }
  return r.data
}
export const register = (data: object) =>
  api.post('/auth/register', data).then((r) => r.data)
export const getMe = () => api.get('/auth/me').then((r) => r.data)

// Dashboard
export const getDashboardOverview = () => api.get('/dashboard/overview').then((r) => r.data)
export const getTrafficData = (hours = 24) => api.get(`/dashboard/traffic?hours=${hours}`).then((r) => r.data)

// Devices
export const getDevices = (params?: object) => api.get('/devices', { params }).then((r) => r.data)
export const getDevice = (id: number) => api.get(`/devices/${id}`).then((r) => r.data)
export const createDevice = (data: object) => api.post('/devices', data).then((r) => r.data)
export const updateDevice = (id: number, data: object) => api.put(`/devices/${id}`, data).then((r) => r.data)
export const deleteDevice = (id: number) => api.delete(`/devices/${id}`)

// Metrics
export const getMetrics = (params?: object) => api.get('/metrics', { params }).then((r) => r.data)
export const getDeviceMetrics = (deviceId: number, params?: object) =>
  api.get(`/metrics/${deviceId}`, { params }).then((r) => r.data)
export const getMetricsSummary = () => api.get('/metrics/summary').then((r) => r.data)

// Incidents
export const getIncidents = (params?: object) => api.get('/incidents', { params }).then((r) => r.data)
export const getIncident = (id: number) => api.get(`/incidents/${id}`).then((r) => r.data)
export const createIncident = (data: object) => api.post('/incidents', data).then((r) => r.data)
export const updateIncident = (id: number, data: object) => api.put(`/incidents/${id}`, data).then((r) => r.data)
export const addIncidentNote = (id: number, content: string) =>
  api.post(`/incidents/${id}/notes`, { content }).then((r) => r.data)

// Anomalies
export const getAnomalies = (params?: object) => api.get('/anomalies', { params }).then((r) => r.data)
export const analyzeAnomaly = (data: object) => api.post('/anomalies/analyze', data).then((r) => r.data)
export const acknowledgeAnomaly = (id: number) => api.put(`/anomalies/${id}/acknowledge`).then((r) => r.data)

// Reports
export const getReportSummary = (days = 7) => api.get(`/reports/summary?days=${days}`).then((r) => r.data)
export const exportReport = (days = 7) => api.get(`/reports/export?days=${days}&format=csv`, { responseType: 'blob' })

// Collectors
export const getCollectors = () => api.get('/collectors').then((r) => r.data)
export const createCollector = (data: object) => api.post('/collectors', data).then((r) => r.data)
export const updateCollector = (id: number, data: object) => api.put(`/collectors/${id}`, data).then((r) => r.data)
export const deleteCollector = (id: number) => api.delete(`/collectors/${id}`)

// Notifications
export const getNotifications = (unreadOnly = false) =>
  api.get(`/notifications?unread_only=${unreadOnly}`).then((r) => r.data)
export const markNotificationRead = (id: number) => api.put(`/notifications/${id}/read`).then((r) => r.data)
export const markAllRead = () => api.put('/notifications/read-all').then((r) => r.data)

// Simulation
export const startSimulation = () => api.post('/simulation/start').then((r) => r.data)
export const stopSimulation = () => api.post('/simulation/stop').then((r) => r.data)
export const resetSimulation = () => api.post('/simulation/reset').then((r) => r.data)
export const getSimulationStatus = () => api.get('/simulation/status').then((r) => r.data)

// Copilot
export const askCopilot = (question: string, context?: object) =>
  api.post('/copilot/ask', { question, context }).then((r) => r.data)
