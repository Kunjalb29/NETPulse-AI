import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, RefreshCw, MessageSquare, ChevronDown } from 'lucide-react'
import { getIncidents, createIncident, updateIncident, addIncidentNote } from '@/api/client'
import { getDevices } from '@/api/client'
import {
  PageHeader, Button, Input, Select, SeverityBadge, StatusBadge, Modal, Label, Spinner, EmptyState, Textarea, Card, CardContent
} from '@/components/shared'
import { Bell } from 'lucide-react'
import { toast } from 'sonner'
import { format } from 'date-fns'

const SEVERITIES = ['critical', 'high', 'medium', 'low']
const STATUSES = ['open', 'acknowledged', 'investigating', 'resolved']

export function IncidentsPage() {
  const qc = useQueryClient()
  const [statusFilter, setStatusFilter] = useState('')
  const [severityFilter, setSeverityFilter] = useState('')
  const [search, setSearch] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [selectedIncident, setSelectedIncident] = useState<any>(null)
  const [noteText, setNoteText] = useState('')
  const [form, setForm] = useState({ title: '', description: '', severity: 'medium', device_id: '' })

  const { data: incidents = [], isLoading, refetch } = useQuery({
    queryKey: ['incidents', statusFilter, severityFilter],
    queryFn: () => getIncidents({ status: statusFilter || undefined, severity: severityFilter || undefined }),
    refetchInterval: 30_000,
  })

  const { data: devices = [] } = useQuery({ queryKey: ['devices'], queryFn: () => getDevices() })

  const createMut = useMutation({
    mutationFn: createIncident,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['incidents'] }); setShowCreate(false); toast.success('Incident created') },
    onError: (e: any) => toast.error(e.response?.data?.detail ?? 'Failed'),
  })

  const updateMut = useMutation({
    mutationFn: ({ id, data }: any) => updateIncident(id, data),
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: ['incidents'] })
      setSelectedIncident(updated)
      toast.success('Incident updated')
    },
  })

  const noteMut = useMutation({
    mutationFn: ({ id, content }: any) => addIncidentNote(id, content),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['incidents'] }); setNoteText(''); toast.success('Note added') },
  })

  const filtered = incidents.filter((i: any) =>
    !search || i.title.toLowerCase().includes(search.toLowerCase())
  )

  const getStatusColor = (s: string) => ({
    open: 'bg-red-50 text-red-700', acknowledged: 'bg-amber-50 text-amber-700',
    investigating: 'bg-blue-50 text-blue-700', resolved: 'bg-emerald-50 text-emerald-700',
  }[s] ?? 'bg-gray-50 text-gray-700')

  return (
    <div className="space-y-6">
      <PageHeader
        title="Incidents & Alerts"
        description="Manage and track network incidents"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => refetch()}><RefreshCw className="w-4 h-4" /></Button>
            <Button size="sm" onClick={() => setShowCreate(true)}><Plus className="w-4 h-4" /> Create Incident</Button>
          </>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {STATUSES.map(s => (
          <div key={s} className="stat-card text-center">
            <div className="text-2xl font-bold">{incidents.filter((i: any) => i.status === s).length}</div>
            <div className="text-sm text-muted-foreground capitalize mt-1">{s}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search incidents…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select className="w-40" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
        </Select>
        <Select className="w-40" value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
          <option value="">All Severities</option>
          {SEVERITIES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
        </Select>
      </div>

      {/* Incidents list */}
      {isLoading ? <Spinner /> : filtered.length === 0 ? (
        <EmptyState icon={Bell} title="No incidents found" description="Your network is clean!" />
      ) : (
        <div className="space-y-3">
          {filtered.map((inc: any) => (
            <div
              key={inc.id}
              className="bg-card border border-border rounded-xl p-4 hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => setSelectedIncident(inc)}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-mono text-muted-foreground">INC-{inc.id}</span>
                    <SeverityBadge severity={inc.severity} />
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${getStatusColor(inc.status)}`}>{inc.status}</span>
                  </div>
                  <h3 className="font-semibold text-sm">{inc.title}</h3>
                  {inc.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{inc.description}</p>}
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-xs text-muted-foreground">{format(new Date(inc.created_at), 'MMM d, HH:mm')}</p>
                  {inc.notes?.length > 0 && (
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground mt-1">
                      <MessageSquare className="w-3 h-3" /> {inc.notes.length}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Incident Modal */}
      <Modal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="Create Incident"
        footer={
          <>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button loading={createMut.isPending} onClick={() => createMut.mutate({ ...form, device_id: form.device_id ? Number(form.device_id) : null })}>
              Create Incident
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div><Label>Title *</Label><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. High CPU on Core-Router-01" /></div>
          <div><Label>Description</Label><Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe the incident…" /></div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Severity</Label>
              <Select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}>
                {SEVERITIES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
              </Select>
            </div>
            <div>
              <Label>Affected Device</Label>
              <Select value={form.device_id} onChange={(e) => setForm({ ...form, device_id: e.target.value })}>
                <option value="">— None —</option>
                {devices.map((d: any) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </div>
          </div>
        </div>
      </Modal>

      {/* Incident Detail Modal */}
      {selectedIncident && (
        <Modal
          open={true}
          onClose={() => setSelectedIncident(null)}
          title={`INC-${selectedIncident.id}: ${selectedIncident.title}`}
          footer={<Button variant="outline" onClick={() => setSelectedIncident(null)}>Close</Button>}
        >
          <div className="space-y-4">
            <div className="flex gap-2">
              <SeverityBadge severity={selectedIncident.severity} />
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium capitalize border ${
                { open: 'bg-red-50 text-red-700 border-red-200', acknowledged: 'bg-amber-50 text-amber-700 border-amber-200',
                  investigating: 'bg-blue-50 text-blue-700 border-blue-200', resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200' }[selectedIncident.status as string] ?? ''
              }`}>{selectedIncident.status}</span>
            </div>
            {selectedIncident.description && <p className="text-sm text-muted-foreground">{selectedIncident.description}</p>}
            {selectedIncident.recommendation && (
              <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg">
                <p className="text-xs font-semibold text-blue-800 mb-1">Recommended Action</p>
                <p className="text-xs text-blue-700">{selectedIncident.recommendation}</p>
              </div>
            )}

            {/* Status update */}
            <div>
              <Label>Update Status</Label>
              <div className="flex gap-2 flex-wrap mt-1">
                {STATUSES.map(s => (
                  <button key={s}
                    className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors capitalize ${selectedIncident.status === s ? 'bg-primary text-white border-primary' : 'bg-background border-border hover:bg-muted'}`}
                    onClick={() => updateMut.mutate({ id: selectedIncident.id, data: { status: s } })}
                  >{s}</button>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div>
              <p className="text-sm font-medium mb-2">Investigation Notes ({selectedIncident.notes?.length ?? 0})</p>
              <div className="space-y-2 max-h-40 overflow-y-auto mb-3">
                {(selectedIncident.notes ?? []).map((note: any) => (
                  <div key={note.id} className="p-2.5 bg-muted/40 rounded-lg text-xs">
                    <p>{note.content}</p>
                    <p className="text-muted-foreground mt-1">{format(new Date(note.created_at), 'MMM d, HH:mm')}</p>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <Input className="text-xs" placeholder="Add investigation note…" value={noteText} onChange={(e) => setNoteText(e.target.value)} />
                <Button size="sm" loading={noteMut.isPending} onClick={() => noteText && noteMut.mutate({ id: selectedIncident.id, content: noteText })}>
                  Add
                </Button>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
