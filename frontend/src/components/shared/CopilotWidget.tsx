import { useState } from 'react'
import { Bot, X, Send, Sparkles } from 'lucide-react'
import { askCopilot } from '@/api/client'
import { Button, Input } from '@/components/shared'

interface Message {
  role: 'user' | 'assistant'
  text: string
  disclaimer?: string
}

export function CopilotWidget() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      text: 'Hello! I am NetPulse Copilot. Ask me to explain anomalies, suggest troubleshooting steps for high CPU, memory, latency, packet loss, or offline devices.',
    },
  ])

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || loading) return
    const q = input.trim()
    setInput('')
    setMessages((prev) => [...prev, { role: 'user', text: q }])
    setLoading(true)
    try {
      const res = await askCopilot(q)
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: res.answer, disclaimer: res.disclaimer },
      ])
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'Sorry, I could not reach the Copilot service right now.' },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2 px-4 py-3 rounded-full bg-netblue-600 hover:bg-netblue-700 text-white shadow-xl transition-all"
        title="NetPulse Copilot"
      >
        <Sparkles className="w-4 h-4" />
        <span className="text-sm font-medium">NetPulse Copilot</span>
      </button>

      {open && (
        <div className="fixed bottom-20 right-6 z-50 w-96 max-w-[calc(100vw-2rem)] bg-card border border-border rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-fade-in">
          <div className="flex items-center justify-between px-4 py-3 bg-[hsl(220,30%,10%)] text-white">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5 text-netcyan-400" />
              <div>
                <div className="text-sm font-semibold">NetPulse Copilot</div>
                <div className="text-[11px] text-white/60">AI Troubleshooting Assistant</div>
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="p-1 hover:bg-white/10 rounded-lg">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="h-80 overflow-y-auto p-4 space-y-3 bg-background">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-netblue-600 text-white'
                      : 'bg-card border border-border text-foreground'
                  }`}
                >
                  {m.text}
                </div>
                {m.disclaimer && (
                  <span className="text-[10px] text-muted-foreground mt-1 px-1">{m.disclaimer}</span>
                )}
              </div>
            ))}
            {loading && (
              <div className="text-xs text-muted-foreground italic">Analyzing…</div>
            )}
          </div>

          <form onSubmit={handleSend} className="p-3 border-t border-border bg-card flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about latency, CPU, packet loss…"
              className="text-xs"
            />
            <Button type="submit" size="sm" loading={loading}>
              <Send className="w-3.5 h-3.5" />
            </Button>
          </form>
        </div>
      )}
    </>
  )
}
