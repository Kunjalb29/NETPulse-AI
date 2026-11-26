import { useQuery } from '@tanstack/react-query'
import {
  Server, Wifi, WifiOff, AlertTriangle, Activity, Clock, Cpu, Database, TrendingUp
} from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart, Bar, Legend
} from 'recharts'
import { getDashboardOverview, getTrafficData, startSimulation } from '@/api/client'
import {
  StatCard, Spinner, SeverityBadge, StatusBadge, PageHeader, Button, Card, CardHeader, CardTitle, CardContent
} from '@/components/shared'
import { toast } from 'sonner'
import { format } from 'date-fns'

const COLORS = ['#3b82f6', '#22d3ee', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']

export function OverviewPage() {
  const { data: overview, isLoading } = useQuery({
    queryKey: ['dashboard-overview'],
    queryFn: getDashboardOverview,
    refetchInterval: 30_000,
  })

  const { data: traffic } = useQuery({
    queryKey: ['traffic'],
    queryFn: () => getTrafficData(24),
    refetchInterval: 60_000,
  })

  if (isLoading) return <Spinner />

  const kpis = overview?.kpis ?? {}

  const deviceStatusData = [
    { name: 'Online', value: kpis.active_devices ?? 0 },
    { name: 'Degraded', value: kpis.degraded_devices ?? 0 },
    { name: 'Offline', value: kpis.offline_devices ?? 0 },
  ]

  const trafficPoints = (traffic?.bandwidth_in_mbps ?? []).slice(-24).map((p: any, i: number) => ({
    time: format(new Date(p.timestamp), 'HH:mm'),
    inbound: Math.round(p.value),
    outbound: Math.round(traffic?.bandwidth_out_mbps?.[i]?.value ?? 0),
  }))

  const cpuPoints = (traffic?.cpu_percent ?? []).slice(-24).map((p: any) => ({
    time: format(new Date(p.timestamp), 'HH:mm'),
    cpu: Math.round(p.value),
    mem: 0,
  }))

  const handleStartSim = async () => {
    try {
      const r = await startSimulation()
      toast.success(r.message)
    } catch {
      toast.error('Could not start simulation')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Network Overview"
        description="Real-time network health and performance summary"
        actions={
          <Button variant="outline" size="sm" onClick={handleStartSim}>
            <Activity className="w-4 h-4" />
            Start Demo Simulation
          </Button>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Total Devices" value={kpis.total_devices ?? 0} icon={Server} color="blue" subtitle="Monitored infrastructure" />
        <StatCard title="Active Devices" value={kpis.active_devices ?? 0} icon={Wifi} color="green" subtitle={`${kpis.network_availability ?? 0}% availability`} />
        <StatCard title="Offline Devices" value={kpis.offline_devices ?? 0} icon={WifiOff} color="red" subtitle="Requires attention" />
        <StatCard title="Active Incidents" value={kpis.active_incidents ?? 0} icon={AlertTriangle} color="amber" subtitle="Open & investigating" />
        <StatCard title="Avg Latency" value={`${kpis.avg_latency_ms ?? 0} ms`} icon={Clock} color="cyan" subtitle="Network round-trip" />
        <StatCard title="Avg CPU Usage" value={`${kpis.avg_cpu_percent ?? 0}%`} icon={Cpu} color="purple" subtitle="All monitored devices" />
        <StatCard title="Avg Memory" value={`${kpis.avg_memory_percent ?? 0}%`} icon={Database} color="blue" subtitle="Memory utilization" />
        <StatCard title="Network Availability" value={`${kpis.network_availability ?? 0}%`} icon={TrendingUp} color="green" subtitle="Last 24 hours" />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Traffic Chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Network Traffic (24h)</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">Inbound and outbound bandwidth in Mbps</p>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={trafficPoints}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="time" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="inbound" stroke="#3b82f6" strokeWidth={2} dot={false} name="Inbound (Mbps)" />
                <Line type="monotone" dataKey="outbound" stroke="#22d3ee" strokeWidth={2} dot={false} name="Outbound (Mbps)" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Device Status Pie */}
        <Card>
          <CardHeader>
            <CardTitle>Device Status</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">Distribution by status</p>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={deviceStatusData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                  {deviceStatusData.map((_, i) => (
                    <Cell key={i} fill={['#10b981', '#f59e0b', '#ef4444'][i]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CPU Chart */}
        <Card>
          <CardHeader>
            <CardTitle>CPU Utilization</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">Average across all devices</p>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={cpuPoints.slice(-12)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="time" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => `${v}%`} />
                <Bar dataKey="cpu" fill="#3b82f6" radius={[3, 3, 0, 0]} name="CPU %" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Recent Incidents */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Incidents</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">Latest 5 incidents</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(overview?.recent_incidents ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No recent incidents</p>
              ) : (
                (overview?.recent_incidents ?? []).map((inc: any) => (
                  <div key={inc.id} className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg">
                    <SeverityBadge severity={inc.severity} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{inc.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(inc.created_at), 'MMM d, HH:mm')}
                      </p>
                    </div>
                    <StatusBadge status={inc.status} />
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Anomalies */}
      {(overview?.recent_anomalies ?? []).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Anomalies Detected</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">AI-detected network anomalies</p>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {(overview?.recent_anomalies ?? []).map((a: any) => (
                <div key={a.id} className="flex items-center gap-3 p-3 bg-red-50 border border-red-100 rounded-lg">
                  <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-red-800 truncate">{a.metric_name}</p>
                    <p className="text-xs text-red-600">Device #{a.device_id} · {a.severity}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
