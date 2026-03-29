'use client'

import { Landmark, RefreshCw, Plus, CheckCircle, AlertTriangle } from 'lucide-react'
import { useBankConnections, useSyncBank } from '@/lib/queries/useBankConnections'
import { BankPickerModal } from '@/components/BankPickerModal'
import { Button } from '@/components/ui/button'
import type { BankConnection } from '@/types/app.types'

function formatLastSynced(ts: string | null): string {
  if (!ts) return 'Never synced'
  const diff = Date.now() - new Date(ts).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

function ConnectionRow({ conn }: { conn: BankConnection }) {
  return (
    <div className="flex items-center gap-3">
      {conn.institution_logo ? (
        <img
          src={conn.institution_logo}
          alt={conn.institution_name}
          className="w-7 h-7 rounded-full object-contain bg-white shrink-0"
          onError={(e) => { ;(e.target as HTMLImageElement).style.display = 'none' }}
        />
      ) : (
        <div className="w-7 h-7 rounded-full bg-[var(--bg-surface)] flex items-center justify-center shrink-0">
          <Landmark className="w-3.5 h-3.5 text-[var(--text-muted)]" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-[var(--text-primary)] truncate">
          {conn.institution_name}
          {conn.account_name && (
            <span className="text-[var(--text-muted)] font-normal"> · {conn.account_name}</span>
          )}
        </p>
        <p className="text-xs text-[var(--text-muted)]">
          Synced {formatLastSynced(conn.last_synced_at)}
        </p>
      </div>
      <CheckCircle className="w-4 h-4 text-[var(--accent-green)] shrink-0" />
    </div>
  )
}

interface Props {
  /** If set, shows a banner then clears the URL param */
  successMessage?: string | null
}

export function BankConnectionCard({ successMessage }: Props) {
  const { data: connections, isLoading } = useBankConnections()
  const { mutate: sync, isPending: isSyncing, data: syncResult } = useSyncBank()

  const hasConnections = (connections?.length ?? 0) > 0

  return (
    <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg-surface)] overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2">
          <Landmark className="w-4 h-4 text-[var(--accent-orange)]" />
          <span className="text-sm font-medium text-[var(--text-primary)]">
            Connected Banks
          </span>
          {hasConnections && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[rgba(34,197,94,0.12)] text-[var(--accent-green)] font-medium">
              {connections!.length} linked
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {hasConnections && (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => sync()}
                disabled={isSyncing}
                className="h-7 gap-1.5 text-xs"
              >
                <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
                {isSyncing ? 'Syncing…' : 'Refresh'}
              </Button>
              <BankPickerModal
                trigger={
                  <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs">
                    <Plus className="w-3 h-3" /> Add
                  </Button>
                }
              />
            </>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="px-4 py-3">
        {/* Success / sync result banners */}
        {successMessage && (
          <div className="flex items-center gap-2 text-xs text-[var(--accent-green)] bg-[rgba(34,197,94,0.08)] rounded-lg px-3 py-2 mb-3">
            <CheckCircle className="w-3.5 h-3.5 shrink-0" />
            {successMessage}
          </div>
        )}
        {syncResult && !isSyncing && syncResult.imported > 0 && (
          <div className="flex items-center gap-2 text-xs text-[var(--accent-green)] bg-[rgba(34,197,94,0.08)] rounded-lg px-3 py-2 mb-3">
            <CheckCircle className="w-3.5 h-3.5 shrink-0" />
            {syncResult.imported} new transaction{syncResult.imported !== 1 ? 's' : ''} imported
          </div>
        )}

        {isLoading ? (
          <div className="space-y-2.5 py-1">
            {[1, 2].map((i) => (
              <div key={i} className="flex items-center gap-3 animate-pulse">
                <div className="w-7 h-7 rounded-full bg-[var(--bg-card)]" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 w-32 rounded bg-[var(--bg-card)]" />
                  <div className="h-2.5 w-20 rounded bg-[var(--bg-card)]" />
                </div>
              </div>
            ))}
          </div>
        ) : hasConnections ? (
          <div className="space-y-3">
            {connections!.map((conn) => (
              <ConnectionRow key={conn.id} conn={conn} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <div className="w-10 h-10 rounded-full bg-[rgba(249,115,22,0.1)] flex items-center justify-center">
              <Landmark className="w-5 h-5 text-[var(--accent-orange)]" />
            </div>
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">No bank connected</p>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Connect your bank to sync transactions automatically
              </p>
            </div>
            <BankPickerModal
              trigger={
                <Button size="sm" className="gap-1.5 bg-[var(--accent-orange)] hover:bg-[var(--accent-orange)]/90 text-white">
                  <Plus className="w-4 h-4" />
                  Connect Bank
                </Button>
              }
            />
            <p className="text-[10px] text-[var(--text-muted)] flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" />
              Read-only · 90 days history · Free via GoCardless
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
