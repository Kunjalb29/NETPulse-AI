import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, Filter, Edit2, Trash2, Eye, RefreshCw } from 'lucide-react'
import { getDevices, createDevice, updateDevice, deleteDevice } from '@/api/client'
import {
  PageHeader, Button, Input, Select, StatCard, StatusBadge, Modal, Label, Spinner, EmptyState
} from '@/components/shared'
import { Server, Wifi, WifiOff } from 'lucide-react'
import { toast } from 'sonner'
import { format } from 'date-fns'

const DEVICE_TYPES = ['router', 'switch', 'server', 'firewall', 'virtual_machine', 'other']
const DEVICE_STATUSES = ['online', 'offline', 'degraded', 'maintenance', 'unknown']

const emptyForm = {
  name: '', type: 'router', ip_address: '', location: '', vendor: '', model: '', description: ''
}

export function DevicesPage() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editDevice, setEditDevice] = useState<any>(null)
  const [form, setForm] = useState(emptyForm)
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null)

  const { data: devices = [], isLoading, refetch } = useQuery({
    queryKey: ['devices', search, statusFilter, typeFilter],
    queryFn: () => getDevices({ search, status: statusFilter || undefined, type: typeFilter || undefined }),
    refetchInterval: 30_000,
  })

  const createMut = useMutation({
    mutationFn: createDevice,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['devices'] }); setShowModal(false); toast.success('Device added') },
    onError: (e: any) => toast.error(e.response?.data?.detail ?? 'Failed to add device'),
  })

  const updateMut = useMutation({
    mutationFn: ({ id, data }: any) => updateDevice(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['devices'] }); setShowModal(false); toast.success('Device updated') },
    onError: (e: any) => toast.error(e.response?.data?.detail ?? 'Failed to update device'),
  })

  const deleteMut = useMutation({
    mutationFn: deleteDevice,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['devices'] }); toast.success('Device deleted'); setConfirmDelete(null) },
    onError: () => toast.error('Failed to delete device'),
  })

  const openAdd = () => { setForm(emptyForm); setEditDevice(null); setShowModal(true) }
  const openEdit = (d: any) => { setForm({ ...d }); setEditDevice(d); setShowModal(true) }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (editDevice) updateMut.mutate({ id: editDevice.id, data: form })
    else createMut.mutate(form)
  }

  const online = devices.filter((d: any) => d.status === 'online').length
  const offline = devices.filter((d: any) => d.status === 'offline').length

  return (
    <div className="space-y-6">
      <PageHeader
        title="Device Management"
        description="Manage and monitor all network devices"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              <RefreshCw className="w-4 h-4" />
              Refresh
            </Button>
            <Button size="sm" onClick={openAdd}>
              <Plus className="w-4 h-4" />
              Add Device
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-3 gap-4">
        <StatCard title="Total Devices" value={devices.length} icon={Server} color="blue" />
        <StatCard title="Online" value={online} icon={Wifi} color="green" />
        <StatCard title="Offline" value={offline} icon={WifiOff} color="red" />
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search by name or IP…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select className="w-40" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          {DEVICE_STATUSES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
        </Select>
        <Select className="w-40" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="">All Types</option>
          {DEVICE_TYPES.map(t => <option key={t} value={t}>{t.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>)}
        </Select>
      </div>

      {/* Table */}
      {isLoading ? <Spinner /> : devices.length === 0 ? (
        <EmptyState icon={Server} title="No devices found" description="Add your first device to start monitoring" action={<Button onClick={openAdd}><Plus className="w-4 h-4" /> Add Device</Button>} />
      ) : (
        <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  {['Name', 'Type', 'IP Address', 'Location', 'Vendor', 'Status', 'Last Seen', 'Actions'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {devices.map((d: any) => (
                  <tr key={d.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3 font-medium">{d.name}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 bg-muted rounded text-xs capitalize">{d.type.replace('_', ' ')}</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{d.ip_address}</td>
                    <td className="px-4 py-3 text-muted-foreground">{d.location ?? '—'}</td>
                    <td className="px-4 py-3 text-muted-foreground">{d.vendor ?? '—'}</td>
                    <td className="px-4 py-3"><StatusBadge status={d.status} /></td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {d.last_seen ? format(new Date(d.last_seen), 'MMM d, HH:mm') : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => openEdit(d)} className="p-1.5 hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => setConfirmDelete(d.id)} className="p-1.5 hover:bg-red-50 rounded-lg text-muted-foreground hover:text-red-600">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title={editDevice ? 'Edit Device' : 'Add New Device'}
        footer={
          <>
            <Button variant="outline" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button onClick={handleSubmit} loading={createMut.isPending || updateMut.isPending}>
              {editDevice ? 'Update Device' : 'Add Device'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Device Name *</Label>
              <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Core-Router-01" />
            </div>
            <div>
              <Label>Type *</Label>
              <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                {DEVICE_TYPES.map(t => <option key={t} value={t}>{t.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>)}
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>IP Address *</Label>
              <Input required value={form.ip_address} onChange={(e) => setForm({ ...form, ip_address: e.target.value })} placeholder="192.168.1.1" />
            </div>
            <div>
              <Label>Location</Label>
              <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Data Center A" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Vendor</Label>
              <Input value={form.vendor} onChange={(e) => setForm({ ...form, vendor: e.target.value })} placeholder="Cisco" />
            </div>
            <div>
              <Label>Model</Label>
              <Input value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} placeholder="ISR 4451" />
            </div>
          </div>
          <div>
            <Label>Description</Label>
            <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Optional description" />
          </div>
        </form>
      </Modal>

      {/* Delete confirmation */}
      <Modal
        open={confirmDelete !== null}
        onClose={() => setConfirmDelete(null)}
        title="Delete Device"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmDelete(null)}>Cancel</Button>
            <Button variant="destructive" loading={deleteMut.isPending} onClick={() => confirmDelete && deleteMut.mutate(confirmDelete)}>
              Delete Device
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">
          Are you sure you want to delete this device? This will also delete all associated metrics and anomaly records.
          This action cannot be undone.
        </p>
      </Modal>
    </div>
  )
}
