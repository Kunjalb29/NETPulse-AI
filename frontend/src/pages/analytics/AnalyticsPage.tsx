import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Download, Calendar, BarChart3, TrendingUp, FileText } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend
} from 'recharts'
import { getReportSummary, exportReport } from '@/api/client'
import { PageHeader, Button, Select, StatCard, Spinner, Card, CardHeader, CardTitle, CardContent } from '@/components/shared'
import { toast } from 'sonner'

export function AnalyticsPage() {
  const [days, setDays] = useState(7)
  const [exporting, setExporting] = useState(false)

  const { data: summary, isLoading } = useQuery({
    queryKey: ['report-summary', days],
    queryFn: () => getReportSummary(days),
  })

  const handleExportCSV = async () => {
    setExporting(true)
    try {
      const response = await exportReport(days)
      const url = URL.createObjectURL(response.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `netpulse_report_${days}d.csv`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('CSV report downloaded')
    } catch {
      toast.error('Export failed')
    } finally {
      setExporting(false)
    }
  }

  if (isLoading) return <Spinner />

  const avgMetrics = (summary?.avg_metrics ?? []).slice(0, 6)
  const dailyIncidents = summary?.daily_incidents ?? []

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics & Reports"
        description="Network performance analysis and report generation"
        actions={
          <div className="flex items-center gap-2">
            <Select className="w-32" value={String(days)} onChange={(e) => setDays(Number(e.target.value))}>
              <option value="7">Last 7 days</option>
              <option value="14">Last 14 days</option>
              <option value="30">Last 30 days</option>
            </Select>
            <Button variant="outline" size="sm" onClick={handleExportCSV} loading={exporting}>
              <Download className="w-4 h-4" />
              Export CSV
            </Button>
          </div>
        }
      />

      {/* KPI Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Total Devices" value={summary?.total_devices ?? 0} icon={BarChart3} color="blue" />
        <StatCard title="Network Availability" value={`${summary?.availability_percent ?? 0}%`} icon={TrendingUp} color="green" />
        <StatCard title="Total Incidents" value={summary?.total_incidents ?? 0} icon={FileText} color="amber" subtitle={`${summary?.resolved_incidents ?? 0} resolved`} />
        <StatCard title="Anomalies Detected" value={summary?.total_anomalies ?? 0} icon={BarChart3} color="red" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Incidents */}
        <Card>
          <CardHeader>
            <CardTitle>Daily Incidents ({days} days)</CardTitle>
            <p className="text-xs text-muted-foreground">Number of incidents per day</p>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={dailyIncidents}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="incidents" fill="#3b82f6" radius={[3, 3, 0, 0]} name="Incidents" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Avg Metrics */}
        <Card>
          <CardHeader>
            <CardTitle>Average Metric Values</CardTitle>
            <p className="text-xs text-muted-foreground">Mean across the selected period</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {avgMetrics.map((m: any) => (
                <div key={m.metric_name} className="flex items-center gap-3">
                  <div className="w-36 text-xs text-muted-foreground capitalize truncate">{m.metric_name.replace(/_/g, ' ')}</div>
                  <div className="flex-1 bg-muted rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-primary h-full rounded-full transition-all"
                      style={{ width: `${Math.min(100, (m.avg_value / 100) * 100)}%` }}
                    />
                  </div>
                  <div className="w-12 text-xs font-medium text-right">{m.avg_value}</div>
                </div>
              ))}
              {avgMetrics.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-8">No metric data for selected period</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Report Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Period Summary Report</CardTitle>
          <p className="text-xs text-muted-foreground">Automated network health report for the last {days} days</p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <h4 className="text-sm font-semibold mb-3">Infrastructure</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Total Devices</span><strong>{summary?.total_devices ?? 0}</strong></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Online Devices</span><strong className="text-emerald-600">{summary?.online_devices ?? 0}</strong></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Availability</span><strong>{summary?.availability_percent ?? 0}%</strong></div>
              </div>
            </div>
            <div>
              <h4 className="text-sm font-semibold mb-3">Incidents</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Total Incidents</span><strong>{summary?.total_incidents ?? 0}</strong></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Resolved</span><strong className="text-emerald-600">{summary?.resolved_incidents ?? 0}</strong></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Resolution Rate</span>
                  <strong>{summary?.total_incidents ? Math.round((summary.resolved_incidents / summary.total_incidents) * 100) : 100}%</strong>
                </div>
              </div>
            </div>
            <div>
              <h4 className="text-sm font-semibold mb-3">Anomalies</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Total Detected</span><strong>{summary?.total_anomalies ?? 0}</strong></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Period</span><strong>{days} days</strong></div>
              </div>
            </div>
          </div>
          <div className="mt-6 flex justify-end">
            <Button size="sm" onClick={handleExportCSV} loading={exporting}>
              <Download className="w-4 h-4" />
              Download CSV Report
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
