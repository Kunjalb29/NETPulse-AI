import { useState } from 'react'
import { Settings, Shield, Bell, Database, Palette, User } from 'lucide-react'
import { PageHeader, Card, CardHeader, CardTitle, CardContent, Button, Input, Label, Select } from '@/components/shared'
import { useAuthStore } from '@/store/auth'
import { toast } from 'sonner'

export function SettingsPage() {
  const { user } = useAuthStore()
  const [thresholds, setThresholds] = useState({
    cpu_warning: 75, cpu_critical: 90,
    memory_warning: 80, memory_critical: 92,
    latency_warning: 150, latency_critical: 400,
    packet_loss_warning: 2, packet_loss_critical: 10,
  })

  const handleSaveThresholds = () => toast.success('Thresholds saved (applied to new detections)')

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Application and monitoring configuration" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile */}
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><User className="w-4 h-4" /> User Profile</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div><Label>Full Name</Label><Input defaultValue={user?.full_name ?? ''} /></div>
            <div><Label>Email</Label><Input defaultValue={user?.email ?? ''} type="email" /></div>
            <div><Label>Role</Label><Input disabled value={user?.role?.name ?? ''} className="capitalize opacity-70" /></div>
            <Button size="sm" onClick={() => toast.success('Profile updated')}>Save Changes</Button>
          </CardContent>
        </Card>

        {/* Detection thresholds */}
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle className="flex items-center gap-2"><Shield className="w-4 h-4" /> Detection Thresholds</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'CPU Warning (%)', key: 'cpu_warning' },
                { label: 'CPU Critical (%)', key: 'cpu_critical' },
                { label: 'Memory Warning (%)', key: 'memory_warning' },
                { label: 'Memory Critical (%)', key: 'memory_critical' },
                { label: 'Latency Warning (ms)', key: 'latency_warning' },
                { label: 'Latency Critical (ms)', key: 'latency_critical' },
                { label: 'Packet Loss Warning (%)', key: 'packet_loss_warning' },
                { label: 'Packet Loss Critical (%)', key: 'packet_loss_critical' },
              ].map(({ label, key }) => (
                <div key={key}>
                  <Label>{label}</Label>
                  <Input
                    type="number"
                    value={(thresholds as any)[key]}
                    onChange={(e) => setThresholds({ ...thresholds, [key]: Number(e.target.value) })}
                  />
                </div>
              ))}
            </div>
            <div className="mt-4">
              <Button size="sm" onClick={handleSaveThresholds}>Save Thresholds</Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Notifications */}
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Bell className="w-4 h-4" /> Notification Settings</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            {[
              { label: 'Critical Incidents', defaultChecked: true },
              { label: 'High Severity Anomalies', defaultChecked: true },
              { label: 'Device Offline', defaultChecked: true },
              { label: 'Weekly Reports', defaultChecked: false },
            ].map((n) => (
              <label key={n.label} className="flex items-center gap-3 p-3 border border-border rounded-lg cursor-pointer hover:bg-muted/30">
                <input type="checkbox" defaultChecked={n.defaultChecked} className="w-4 h-4 accent-primary" />
                <span className="text-sm">{n.label}</span>
              </label>
            ))}
          </div>
          <div className="mt-4">
            <Button size="sm" onClick={() => toast.success('Notification settings saved')}>Save Notification Settings</Button>
          </div>
        </CardContent>
      </Card>

      {/* System Info */}
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Database className="w-4 h-4" /> System Information</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            {[
              { label: 'Application', value: 'NetPulse AI v1.0' },
              { label: 'Stack', value: 'React + FastAPI' },
              { label: 'Database', value: 'PostgreSQL' },
              { label: 'ML Engine', value: 'Scikit-learn (Isolation Forest)' },
            ].map((info) => (
              <div key={info.label} className="p-3 bg-muted/40 rounded-lg">
                <div className="text-xs text-muted-foreground">{info.label}</div>
                <div className="font-medium mt-0.5">{info.value}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
