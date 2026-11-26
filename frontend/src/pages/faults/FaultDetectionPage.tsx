import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { RefreshCw, AlertTriangle, Shield, CheckCircle } from 'lucide-react'
import { getAnomalies, acknowledgeAnomaly, analyzeAnomaly, getDevices } from '@/api/client'
import { PageHeader, Button, Select, SeverityBadge, Spinner, EmptyState, StatCard, Card, CardHeader, CardTitle, CardContent, Modal, Label, Input } from '@/components/shared'
import { toast } from 'sonner'
import { format } from 'date-fns'

export function FaultDetectionPage() {
  const qc = useQueryClient()
  const [statusFilter, setStatusFilter] = useState('')
  const [showAnalyze, setShowAnalyze] = useState(false)
  const [analyzeForm, setAnalyzeForm] = useState({ device_id: '', metric_name: 'cpu_percent', values: '' })
  const [analyzeResult, setAnalyzeResult] = useState<any>(null)

  const { data: anomalies = [], isLoading, refetch } = useQuery({
    queryKey: ['anomalies', statusFilter],
    queryFn: () => getAnomalies({ status: statusFilter || undefined }),
    refetchInterval: 30_000,
  })

  const { data: devices = [] } = useQuery({ queryKey: ['devices'], queryFn: () => getDevices() })

  const ackMut = useMutation({
    mutationFn: acknowledgeAnomaly,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['anomalies'] }); toast.success('Anomaly acknowledged') },
  })

  const analyzeMut = useMutation({
    mutationFn: (data: any) => analyzeAnomaly(data),
    onSuccess: (result) => { setAnalyzeResult(result); toast.success('Analysis complete') },
    onError: (e: any) => toast.error(e.response?.data?.detail ?? 'Analysis failed'),
  })

  const handleAnalyze = () => {
    if (!analyzeForm.device_id || !analyzeForm.values) { toast.error('Fill all fields'); return }
    const values = analyzeForm.values.split(',').map(v => parseFloat(v.trim())).filter(v => !isNaN(v))
    if (values.length < 5) { toast.error('Need at least 5 values'); return }
    analyzeMut.mutate({ device_id: Number(analyzeForm.device_id), metric_name: analyzeForm.metric_name, values })
  }

  const open = anomalies.filter((a: any) => a.status === 'open').length
  const acked = anomalies.filter((a: any) => a.status === 'acknowledged').length
  const resolved = anomalies.filter((a: any) => a.status === 'resolved').length
  const critical = anomalies.filter((a: any) => a.severity === 'critical').length

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fault Detection Engine"
        description="AI-powered anomaly detection and rule-based fault identification"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => refetch()}><RefreshCw className="w-4 h-4" /></Button>
            <Button size="sm" onClick={() => setShowAnalyze(true)}>Run ML Analysis</Button>
          </>
        }
      />

      <div className="grid grid-cols-4 gap-4">
        <StatCard title="Open Anomalies" value={open} icon={AlertTriangle} color="red" />
        <StatCard title="Acknowledged" value={acked} icon={Shield} color="amber" />
        <StatCard title="Resolved" value={resolved} icon={CheckCircle} color="green" />
        <StatCard title="Critical Severity" value={critical} icon={AlertTriangle} color="red" />
      </div>

      {/* Detection methods info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl">
          <h3 className="font-semibold text-blue-800 text-sm mb-1">Rule-Based Detection</h3>
          <p className="text-xs text-blue-700">Monitors CPU ({'>'} 75%), Memory ({'>'} 80%), Latency ({'>'} 150ms), Packet Loss ({'>'} 2%), and device availability.</p>
        </div>
        <div className="p-4 bg-purple-50 border border-purple-100 rounded-xl">
          <h3 className="font-semibold text-purple-800 text-sm mb-1">ML Anomaly Detection (Isolation Forest)</h3>
          <p className="text-xs text-purple-700">Uses unsupervised learning to detect statistical anomalies in metric time series. Provides anomaly score and severity classification.</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Select className="w-40" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="open">Open</option>
          <option value="acknowledged">Acknowledged</option>
          <option value="resolved">Resolved</option>
        </Select>
      </div>

      {isLoading ? <Spinner /> : anomalies.length === 0 ? (
        <EmptyState icon={Shield} title="No anomalies detected" description="Network is operating within normal parameters. Start the demo simulation to generate test data." />
      ) : (
        <div className="space-y-3">
          {anomalies.map((a: any) => (
            <div key={a.id} className="bg-card border border-border rounded-xl p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <SeverityBadge severity={a.severity} />
                    <span className="text-xs bg-muted px-2 py-0.5 rounded-full capitalize">{a.detection_method.replace('_', ' ')}</span>
                    <span className="text-xs text-muted-foreground capitalize">{a.status}</span>
                  </div>
                  <h3 className="font-medium text-sm">{a.description}</h3>
                  <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                    <span>Metric: <strong className="text-foreground">{a.metric_name}</strong></span>
                    {a.metric_value && <span>Value: <strong className="text-foreground">{a.metric_value}</strong></span>}
                    {a.anomaly_score && <span>Score: <strong className="text-foreground">{a.anomaly_score.toFixed(3)}</strong></span>}
                    <span>Device: <strong className="text-foreground">#{a.device_id}</strong></span>
                  </div>
                  {a.recommendation && (
                    <div className="mt-2 p-2 bg-amber-50 border border-amber-100 rounded-lg">
                      <p className="text-xs text-amber-800"><span className="font-semibold">Recommendation: </span>{a.recommendation}</p>
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground mt-2">{format(new Date(a.detected_at), 'MMM d, HH:mm:ss')}</p>
                </div>
                {a.status === 'open' && (
                  <Button size="sm" variant="outline" loading={ackMut.isPending} onClick={() => ackMut.mutate(a.id)}>
                    Acknowledge
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ML Analysis Modal */}
      <Modal
        open={showAnalyze}
        onClose={() => { setShowAnalyze(false); setAnalyzeResult(null) }}
        title="Run ML Anomaly Analysis"
        footer={
          <>
            <Button variant="outline" onClick={() => { setShowAnalyze(false); setAnalyzeResult(null) }}>Close</Button>
            {!analyzeResult && <Button loading={analyzeMut.isPending} onClick={handleAnalyze}>Run Analysis</Button>}
          </>
        }
      >
        <div className="space-y-4">
          {!analyzeResult ? (
            <>
              <p className="text-sm text-muted-foreground">Run Isolation Forest anomaly detection on a custom metric time series.</p>
              <div>
                <Label>Device</Label>
                <Select value={analyzeForm.device_id} onChange={(e) => setAnalyzeForm({ ...analyzeForm, device_id: e.target.value })}>
                  <option value="">Select device…</option>
                  {devices.map((d: any) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </Select>
              </div>
              <div>
                <Label>Metric Name</Label>
                <Select value={analyzeForm.metric_name} onChange={(e) => setAnalyzeForm({ ...analyzeForm, metric_name: e.target.value })}>
                  <option value="cpu_percent">CPU %</option>
                  <option value="memory_percent">Memory %</option>
                  <option value="latency_ms">Latency ms</option>
                  <option value="packet_loss_percent">Packet Loss %</option>
                  <option value="bandwidth_in_mbps">Bandwidth In</option>
                </Select>
              </div>
              <div>
                <Label>Values (comma-separated, min 5)</Label>
                <Input
                  value={analyzeForm.values}
                  onChange={(e) => setAnalyzeForm({ ...analyzeForm, values: e.target.value })}
                  placeholder="e.g. 45, 50, 48, 52, 95, 51, 49"
                />
                <p className="text-xs text-muted-foreground mt-1">Provide at least 5 historical values. The last value is analyzed.</p>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <div className={`p-4 rounded-xl border ${analyzeResult.anomaly_detected ? 'bg-red-50 border-red-200' : 'bg-emerald-50 border-emerald-200'}`}>
                <h3 className={`font-semibold ${analyzeResult.anomaly_detected ? 'text-red-800' : 'text-emerald-800'}`}>
                  {analyzeResult.anomaly_detected ? '⚠ Anomaly Detected' : '✓ Normal Behavior'}
                </h3>
                <div className="text-sm mt-2 space-y-1">
                  <p>Anomaly Score: <strong>{analyzeResult.anomaly_score}</strong></p>
                  {analyzeResult.severity && <p>Severity: <strong className="capitalize">{analyzeResult.severity}</strong></p>}
                  <p>Latest Value: <strong>{analyzeResult.latest_value}</strong></p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Results are based on Isolation Forest statistical analysis. Anomaly scores {'<'} -0.1 indicate potential anomalies.
                This is not a guarantee of failure.
              </p>
            </div>
          )}
        </div>
      </Modal>
    </div>
  )
}
