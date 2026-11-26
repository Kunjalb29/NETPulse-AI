import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Trash2, RefreshCw, Database, CheckCircle, XCircle } from 'lucide-react'
import { getCollectors, createCollector, deleteCollector, updateCollector } from '@/api/client'
import { startSimulation, stopSimulation, resetSimulation, getSimulationStatus } from '@/api/client'
import { PageHeader, Button, Input, Select, Label, Modal, Spinner, EmptyState, StatCard, Card, CardHeader, CardTitle, CardContent } from '@/components/shared'
import { toast } from 'sonner'
import { format } from 'date-fns'

const COLLECTOR_TYPES = ['rest_api', 'prometheus', 'snmp', 'csv']

export function DataCollectionPage() {
  const qc = useQueryClient()
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ name: '', type: 'rest_api', description: '' })

  const { data: collectors = [], isLoading } = useQuery({ queryKey: ['collectors'], queryFn: getCollectors })
  const { data: simStatus } = useQuery({ queryKey: ['sim-status'], queryFn: getSimulationStatus, refetchInterval: 10_000 })

  const createMut = useMutation({
    mutationFn: createCollector,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['collectors'] }); setShowAdd(false); toast.success('Collector added') },
    onError: (e: any) => toast.error(e.response?.data?.detail ?? 'Failed'),
  })

  const deleteMut = useMutation({
    mutationFn: deleteCollector,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['collectors'] }); toast.success('Collector removed') },
  })

  const handleStart = async () => { try { const r = await startSimulation(); toast.success(r.message); qc.invalidateQueries({ queryKey: ['sim-status'] }) } catch { toast.error('Failed') } }
  const handleStop = async () => { try { const r = await stopSimulation(); toast.info(r.message); qc.invalidateQueries({ queryKey: ['sim-status'] }) } catch { toast.error('Failed') } }
  const handleReset = async () => { try { const r = await resetSimulation(); toast.success(r.message) } catch { toast.error('Failed') } }

  const active = collectors.filter((c: any) => c.status === 'active').length
  const errors = collectors.filter((c: any) => c.status === 'error').length

  return (
    <div className="space-y-6">
      <PageHeader
        title="Data Collection"
        description="Manage data sources and collection pipelines"
        actions={
          <Button size="sm" onClick={() => setShowAdd(true)}><Plus className="w-4 h-4" /> Add Collector</Button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <StatCard title="Total Collectors" value={collectors.length} icon={Database} color="blue" />
        <StatCard title="Active" value={active} icon={CheckCircle} color="green" />
        <StatCard title="Errors" value={errors} icon={XCircle} color="red" />
      </div>

      {/* Demo simulation */}
      <Card>
        <CardHeader>
          <CardTitle>Demo Simulation Engine</CardTitle>
          <p className="text-xs text-muted-foreground mt-0.5">Generate realistic network metrics for demonstration purposes</p>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${simStatus?.running ? 'bg-emerald-500 animate-pulse' : 'bg-gray-300'}`} />
              <span className="text-sm font-medium">{simStatus?.running ? 'Simulation Running' : 'Simulation Stopped'}</span>
              {simStatus?.running && (
                <span className="text-xs text-muted-foreground">Updates every {simStatus?.interval_seconds}s</span>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleReset}>Reset Data</Button>
              {simStatus?.running
                ? <Button size="sm" variant="destructive" onClick={handleStop}>Stop Simulation</Button>
                : <Button size="sm" onClick={handleStart}>Start Simulation</Button>
              }
            </div>
          </div>
          <div className="mt-4 p-3 bg-blue-50 border border-blue-100 rounded-lg">
            <p className="text-xs text-blue-800">
              <strong>DEMO MODE:</strong> The simulation generates synthetic network metrics (CPU, memory, latency, bandwidth, packet loss)
              for all 20 demo devices every 30 seconds. This data is clearly labelled as demo/simulation and is not from real network devices.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Collectors table */}
      {isLoading ? <Spinner /> : collectors.length === 0 ? (
        <EmptyState icon={Database} title="No data collectors configured" description="Add a collector to start ingesting network metrics"
          action={<Button onClick={() => setShowAdd(true)}><Plus className="w-4 h-4" /> Add Collector</Button>}
        />
      ) : (
        <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                {['Name', 'Type', 'Status', 'Collections', 'Errors', 'Last Collection', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {collectors.map((c: any) => (
                <tr key={c.id} className="hover:bg-muted/20">
                  <td className="px-4 py-3 font-medium">{c.name}</td>
                  <td className="px-4 py-3"><span className="px-2 py-0.5 bg-muted rounded text-xs capitalize">{c.type.replace('_', ' ')}</span></td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${c.status === 'active' ? 'bg-emerald-50 text-emerald-700' : c.status === 'error' ? 'bg-red-50 text-red-700' : 'bg-gray-50 text-gray-700'}`}>{c.status}</span>
                  </td>
                  <td className="px-4 py-3">{c.collection_count}</td>
                  <td className="px-4 py-3 text-red-600">{c.error_count}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{c.last_collection ? format(new Date(c.last_collection), 'MMM d, HH:mm') : '—'}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => deleteMut.mutate(c.id)} className="p-1.5 hover:bg-red-50 rounded-lg text-muted-foreground hover:text-red-600">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        title="Add Data Collector"
        footer={
          <>
            <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button loading={createMut.isPending} onClick={() => createMut.mutate(form)}>Add Collector</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div><Label>Name *</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Prometheus Main" /></div>
          <div>
            <Label>Type *</Label>
            <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {COLLECTOR_TYPES.map(t => <option key={t} value={t}>{t.replace('_', ' ').toUpperCase()}</option>)}
            </Select>
          </div>
          <div><Label>Description</Label><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Optional description" /></div>
        </div>
      </Modal>
    </div>
  )
}
