import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { RefreshCw, Activity, Cpu, Database, Wifi, Clock, ArrowDown, ArrowUp } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { getDevices, getMetrics, getMetricsSummary } from '@/api/client'
import { PageHeader, Button, Select, StatCard, Spinner, Card, CardHeader, CardTitle, CardContent } from '@/components/shared'
import { format } from 'date-fns'

const METRIC_COLORS: Record<string, string> = {
  cpu_percent: '#3b82f6',
  memory_percent: '#8b5cf6',
  latency_ms: '#f59e0b',
  bandwidth_in_mbps: '#10b981',
  bandwidth_out_mbps: '#06b6d4',
  packet_loss_percent: '#ef4444',
}

export function LiveMetricsPage() {
  const [selectedDevice, setSelectedDevice] = useState<string>('')
  const [hours, setHours] = useState(1)
  const [refreshInterval, setRefreshInterval] = useState(30_000)

  const { data: devices = [] } = useQuery({ queryKey: ['devices'], queryFn: () => import('@/api/client').then(m => m.getDevices()) })
  const { data: summary = [] } = useQuery({
    queryKey: ['metrics-summary'],
    queryFn: () => import('@/api/client').then(m => m.getMetricsSummary()),
    refetchInterval: refreshInterval,
  })
  const { data: metrics = [], isLoading, refetch } = useQuery({
    queryKey: ['metrics', selectedDevice, hours],
    queryFn: () => import('@/api/client').then(m =>
      selectedDevice ? m.getDeviceMetrics(Number(selectedDevice), { hours }) : m.getMetrics({ hours, limit: 500 })
    ),
    refetchInterval: refreshInterval,
  })

  const metricNames: string[] = [...new Set<string>(metrics.map((m: any) => String(m.metric_name)))]
  const chartDataByMetric: Record<string, any[]> = {}
  for (const name of metricNames) {
    chartDataByMetric[name] = metrics
      .filter((m: any) => m.metric_name === name)
      .slice(0, 50)
      .reverse()
      .map((m: any) => ({
        time: format(new Date(m.timestamp), 'HH:mm:ss'),
        value: Math.round(m.metric_value * 10) / 10,
      }))
  }

  const getLatestValue = (name: string) => {
    const vals = metrics.filter((m: any) => m.metric_name === name)
    return vals.length ? vals[0].metric_value.toFixed(1) : '—'
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Live Metrics"
        description="Real-time network performance monitoring"
        actions={
          <div className="flex items-center gap-2">
            <Select value={String(refreshInterval)} onChange={(e) => setRefreshInterval(Number(e.target.value))} className="w-36 text-xs">
              <option value="10000">Every 10s</option>
              <option value="30000">Every 30s</option>
              <option value="60000">Every 1m</option>
              <option value="300000">Every 5m</option>
            </Select>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              <RefreshCw className="w-4 h-4" />
              Refresh
            </Button>
          </div>
        }
      />

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <Select className="w-56" value={selectedDevice} onChange={(e) => setSelectedDevice(e.target.value)}>
          <option value="">All Devices</option>
          {devices.map((d: any) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </Select>
        <Select className="w-32" value={String(hours)} onChange={(e) => setHours(Number(e.target.value))}>
          <option value="1">Last 1h</option>
          <option value="3">Last 3h</option>
          <option value="6">Last 6h</option>
          <option value="24">Last 24h</option>
        </Select>
      </div>

      {/* Quick stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard title="CPU" value={`${getLatestValue('cpu_percent')}%`} icon={Cpu} color="blue" />
        <StatCard title="Memory" value={`${getLatestValue('memory_percent')}%`} icon={Database} color="purple" />
        <StatCard title="Latency" value={`${getLatestValue('latency_ms')} ms`} icon={Clock} color="amber" />
        <StatCard title="BW In" value={`${getLatestValue('bandwidth_in_mbps')} M`} icon={ArrowDown} color="green" />
        <StatCard title="BW Out" value={`${getLatestValue('bandwidth_out_mbps')} M`} icon={ArrowUp} color="cyan" />
        <StatCard title="Pkt Loss" value={`${getLatestValue('packet_loss_percent')}%`} icon={Wifi} color="red" />
      </div>

      {/* Charts */}
      {isLoading ? <Spinner /> : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {['cpu_percent', 'memory_percent', 'latency_ms', 'bandwidth_in_mbps', 'bandwidth_out_mbps', 'packet_loss_percent']
            .filter(name => chartDataByMetric[name]?.length > 0)
            .map(name => (
              <Card key={name}>
                <CardHeader>
                  <CardTitle>{name.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</CardTitle>
                  <p className="text-xs text-muted-foreground">{chartDataByMetric[name]?.length} data points</p>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={180}>
                    <LineChart data={chartDataByMetric[name]}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="time" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="value"
                        stroke={METRIC_COLORS[name] ?? '#3b82f6'}
                        strokeWidth={2}
                        dot={false}
                        name={name}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            ))}
          {Object.keys(chartDataByMetric).length === 0 && (
            <div className="lg:col-span-2 text-center py-16 text-muted-foreground">
              <Activity className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="font-medium">No metric data available</p>
              <p className="text-sm mt-1">Start the demo simulation to generate live metrics</p>
            </div>
          )}
        </div>
      )}

      {/* Summary table */}
      {summary.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Metric Summary (Last 1h)</CardTitle></CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  {['Metric', 'Average', 'Maximum', 'Minimum'].map(h => (
                    <th key={h} className="px-4 py-2 text-left text-xs font-semibold text-muted-foreground uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {summary.map((s: any) => (
                  <tr key={s.metric_name} className="hover:bg-muted/20">
                    <td className="px-4 py-2 font-medium capitalize">{s.metric_name.replace(/_/g, ' ')}</td>
                    <td className="px-4 py-2">{s.avg}</td>
                    <td className="px-4 py-2 text-red-600">{s.max}</td>
                    <td className="px-4 py-2 text-emerald-600">{s.min}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
