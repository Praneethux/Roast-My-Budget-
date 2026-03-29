'use client'

import { useState, useEffect, useCallback } from 'react'
import { Search, Landmark, Loader2, ExternalLink } from 'lucide-react'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { GCInstitution } from '@/lib/gocardless'

interface Props {
  trigger: React.ReactNode
  onClose?: () => void
}

export function BankPickerModal({ trigger, onClose }: Props) {
  const [open, setOpen] = useState(false)
  const [institutions, setInstitutions] = useState<GCInstitution[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [connecting, setConnecting] = useState<string | null>(null) // institution id
  const [error, setError] = useState<string | null>(null)

  const fetchInstitutions = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/gocardless/institutions?country=GB')
      if (!res.ok) throw new Error('Failed to load banks')
      const data = await res.json()
      setInstitutions(data.institutions ?? [])
    } catch {
      setError('Could not load banks. Check your connection.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (open) fetchInstitutions()
  }, [open, fetchInstitutions])

  const filtered = institutions.filter((i) =>
    i.name.toLowerCase().includes(search.toLowerCase())
  )

  async function handleSelect(institution: GCInstitution) {
    setConnecting(institution.id)
    setError(null)
    try {
      const res = await fetch('/api/gocardless/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ institutionId: institution.id }),
      })
      if (!res.ok) {
        const d = await res.json()
        throw new Error(d.error ?? 'Failed to connect')
      }
      const { link } = await res.json()
      // Redirect to bank OAuth — page will leave the app temporarily
      window.location.href = link
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
      setConnecting(null)
    }
  }

  function handleOpenChange(v: boolean) {
    setOpen(v)
    if (!v) {
      setSearch('')
      setError(null)
      onClose?.()
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Connect your bank</DialogTitle>
        </DialogHeader>

        <p className="text-xs text-[var(--text-muted)] -mt-2">
          Powered by GoCardless Open Banking. Read-only access — we can never move money.
        </p>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)] pointer-events-none" />
          <Input
            placeholder="Search your bank…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            autoFocus
          />
        </div>

        {error && (
          <p className="text-xs text-[var(--accent-red)] bg-[rgba(239,68,68,0.08)] rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <div className="max-h-[360px] overflow-y-auto -mx-1 px-1 space-y-1">
          {loading ? (
            <div className="flex items-center justify-center py-12 gap-2 text-[var(--text-muted)]">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-sm">Loading banks…</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-10 text-[var(--text-muted)] text-sm">
              {search ? `No results for "${search}"` : 'No banks available'}
            </div>
          ) : (
            filtered.map((institution) => (
              <button
                key={institution.id}
                onClick={() => handleSelect(institution)}
                disabled={!!connecting}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-[8px] hover:bg-[var(--bg-card-hover)] transition-colors text-left disabled:opacity-50 group"
              >
                {institution.logo ? (
                  <img
                    src={institution.logo}
                    alt={institution.name}
                    className="w-8 h-8 rounded-full object-contain bg-white shrink-0"
                    onError={(e) => {
                      ;(e.target as HTMLImageElement).style.display = 'none'
                    }}
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[var(--bg-surface)] flex items-center justify-center shrink-0">
                    <Landmark className="w-4 h-4 text-[var(--text-muted)]" />
                  </div>
                )}
                <span className="flex-1 text-sm text-[var(--text-primary)] font-medium">
                  {institution.name}
                </span>
                {connecting === institution.id ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-orange)] shrink-0" />
                ) : (
                  <ExternalLink className="w-3.5 h-3.5 text-[var(--text-muted)] opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                )}
              </button>
            ))
          )}
        </div>

        <p className="text-[10px] text-[var(--text-muted)] text-center border-t border-[var(--border)] pt-3">
          You&apos;ll be redirected to your bank to approve access. 90-day history, read-only.
        </p>
      </DialogContent>
    </Dialog>
  )
}
