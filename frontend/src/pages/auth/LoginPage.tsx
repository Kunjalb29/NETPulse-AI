import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Radio, Eye, EyeOff } from 'lucide-react'
import { toast } from 'sonner'
import { login } from '@/api/client'
import { useAuthStore } from '@/store/auth'
import { Button, Input, Label } from '@/components/shared'

export function LoginPage() {
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()
  const [form, setForm] = useState({ email: 'admin@netpulse.ai', password: 'admin123' })
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const data = await login(form.email, form.password)
      setAuth(data.access_token, data.user)
      toast.success(`Welcome back, ${data.user.full_name ?? data.user.username}!`)
      navigate('/overview')
    } catch (err: any) {
      toast.error(err.response?.data?.detail ?? 'Login failed. Check credentials.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-[hsl(220,30%,10%)] to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-netblue-600 rounded-2xl shadow-xl mb-4">
            <Radio className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">NetPulse AI</h1>
          <p className="text-netcyan-400 text-sm mt-1">Network Monitoring & Intelligence Platform</p>
        </div>

        {/* Card */}
        <div className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-8 shadow-2xl">
          <h2 className="text-lg font-semibold text-white mb-6">Sign in to your account</h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <Label className="text-white/80">Email address</Label>
              <Input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="bg-white/5 border-white/10 text-white placeholder:text-white/30 focus:border-netblue-400"
                placeholder="admin@netpulse.ai"
              />
            </div>

            <div>
              <Label className="text-white/80">Password</Label>
              <div className="relative">
                <Input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="bg-white/5 border-white/10 text-white placeholder:text-white/30 focus:border-netblue-400 pr-10"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" loading={loading} size="lg" className="w-full bg-netblue-600 hover:bg-netblue-700 text-white border-0">
              Sign In
            </Button>
          </form>

          {/* Demo credentials */}
          <div className="mt-6 p-4 bg-white/5 rounded-xl border border-white/10">
            <p className="text-xs font-medium text-netcyan-400 mb-2">🎯 Demo Credentials</p>
            <div className="space-y-1 text-xs text-white/60">
              <div>Admin: <span className="text-white/80">admin@netpulse.ai / admin123</span></div>
              <div>Engineer: <span className="text-white/80">engineer@netpulse.ai / eng123</span></div>
              <div>Viewer: <span className="text-white/80">viewer@netpulse.ai / view123</span></div>
            </div>
          </div>
        </div>

        <p className="text-center text-white/30 text-xs mt-6">
          NetPulse AI v1.0 — Enterprise Network Intelligence
        </p>
      </div>
    </div>
  )
}
