import { useState } from 'react'
import { Search, Bell, ChevronDown, Wifi, WifiOff } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { getNotifications, markAllRead } from '@/api/client'
import { useAuthStore } from '@/store/auth'
import { toast } from 'sonner'

export function TopNav() {
  const { user } = useAuthStore()
  const [showNotifs, setShowNotifs] = useState(false)
  const [search, setSearch] = useState('')

  const { data: notifications = [], refetch } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => getNotifications(),
    refetchInterval: 60_000,
  })

  const unreadCount = notifications.filter((n: any) => !n.is_read).length

  const handleMarkAllRead = async () => {
    await markAllRead()
    refetch()
    toast.success('All notifications marked as read')
  }

  return (
    <header className="h-14 border-b border-border bg-card flex items-center px-6 gap-4 flex-shrink-0">
      {/* Search */}
      <div className="relative flex-1 max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          className="w-full pl-9 pr-4 py-1.5 text-sm border border-border rounded-lg bg-background
            focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
          placeholder="Search devices, incidents, metrics…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="flex items-center gap-3 ml-auto">
        {/* System health */}
        <div className="flex items-center gap-1.5 text-sm text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
          <Wifi className="w-3.5 h-3.5" />
          <span className="font-medium">System Online</span>
        </div>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setShowNotifs(!showNotifs)}
            className="relative p-2 rounded-lg hover:bg-muted transition-colors"
          >
            <Bell className="w-5 h-5 text-muted-foreground" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifs && (
            <div className="absolute right-0 top-full mt-1 w-80 bg-card border border-border rounded-xl shadow-xl z-50">
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <span className="font-semibold text-sm">Notifications</span>
                {unreadCount > 0 && (
                  <button onClick={handleMarkAllRead} className="text-xs text-primary hover:underline">
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-4 text-center text-sm text-muted-foreground">No notifications</div>
                ) : (
                  notifications.slice(0, 10).map((n: any) => (
                    <div
                      key={n.id}
                      className={`px-4 py-3 border-b border-border last:border-0 ${!n.is_read ? 'bg-blue-50/50' : ''}`}
                    >
                      <div className="text-sm font-medium">{n.title}</div>
                      {n.message && <div className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.message}</div>}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User */}
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-netblue-600 rounded-full flex items-center justify-center text-xs font-bold text-white">
            {user?.username?.[0]?.toUpperCase() ?? 'U'}
          </div>
          <div className="text-sm font-medium hidden md:block">{user?.full_name ?? user?.username}</div>
        </div>
      </div>
    </header>
  )
}
