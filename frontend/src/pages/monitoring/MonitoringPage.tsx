import { Network, Activity, Server, Wifi, TrendingUp, AlertCircle } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { getDashboardOverview } from '@/api/client'
import { PageHeader, StatCard, Spinner, Card, CardHeader, CardTitle, CardContent, StatusBadge } from '@/components/shared'

export function MonitoringPage() {
  const { data: overview, isLoading } = useQuery({
    queryKey: ['dashboard-overview'],
    queryFn: getDashboardOverview,
    refetchInterval: 30_000,
  })

  if (isLoading) return <Spinner />
  const kpis = overview?.kpis ?? {}

  return (
    <div className="space-y-6">
      <PageHeader
        title="Network Monitoring"
        description="Real-time view of network health and infrastructure status"
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Network Availability" value={`${kpis.network_availability ?? 0}%`} icon={Wifi} color="green" />
        <StatCard title="Active Devices" value={kpis.active_devices ?? 0} icon={Server} color="blue" />
        <StatCard title="Avg Latency" value={`${kpis.avg_latency_ms ?? 0} ms`} icon={Activity} color="cyan" />
        <StatCard title="Active Incidents" value={kpis.active_incidents ?? 0} icon={AlertCircle} color="red" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Network Health Status</CardTitle>
          <p className="text-xs text-muted-foreground mt-0.5">Current state of monitored network segments</p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { label: 'Core Network', status: kpis.network_availability > 95 ? 'online' : 'degraded', detail: `${kpis.avg_latency_ms}ms avg latency` },
              { label: 'WAN Links', status: kpis.offline_devices === 0 ? 'online' : 'degraded', detail: `${kpis.active_devices} active links` },
              { label: 'Data Centers', status: 'online', detail: 'Redundant power and cooling' },
              { label: 'Edge Locations', status: kpis.degraded_devices > 0 ? 'degraded' : 'online', detail: `${kpis.degraded_devices} degraded nodes` },
            ].map((seg) => (
              <div key={seg.label} className="flex items-center gap-4 p-4 border border-border rounded-xl">
                <Network className="w-8 h-8 text-muted-foreground/40" />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">{seg.label}</span>
                    <StatusBadge status={seg.status} />
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{seg.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Anomalies</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {(overview?.recent_anomalies ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No recent anomalies — network operating normally</p>
            ) : (
              (overview?.recent_anomalies ?? []).map((a: any) => (
                <div key={a.id} className="flex items-center gap-4 p-3 bg-muted/30 rounded-lg">
                  <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium capitalize">{a.metric_name.replace(/_/g, ' ')} anomaly</p>
                    <p className="text-xs text-muted-foreground">Device #{a.device_id} · {a.severity}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
