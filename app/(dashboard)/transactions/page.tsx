'use client'

import { useState, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Plus, ArrowLeftRight } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTransactions } from '@/lib/queries/useTransactions'
import { useCurrentBudget } from '@/lib/queries/useBudget'
import { useProfile } from '@/lib/queries/useStreak'
import { useBankConnections, useSyncBank } from '@/lib/queries/useBankConnections'
import { createTransaction, deleteTransaction } from '@/lib/actions/transactions.actions'
import { createTransactionSchema } from '@/lib/validations/transaction.schema'
import { formatCurrency } from '@/lib/utils/currency'
import { formatDate } from '@/lib/utils/dates'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
import { useQueryClient } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { BankConnectionCard } from '@/components/BankConnectionCard'

function AddTransactionModal({ budgetId, categories, onCreated }: {
  budgetId?: string
  categories: { id: string; name: string; emoji: string }[]
  onCreated: () => void
}) {
  const [open, setOpen] = useState(false)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { register, handleSubmit, setValue, reset, formState: { errors, isSubmitting } } = useForm<any>({
    resolver: zodResolver(createTransactionSchema) as any,
    defaultValues: {
      transaction_date: new Date().toISOString().split('T')[0],
      budget_id: budgetId,
      category: 'Uncategorised',
    },
  })

  async function onSubmit(data: Parameters<typeof createTransaction>[0]) {
    await createTransaction(data)
    reset()
    setOpen(false)
    onCreated()
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5"><Plus className="w-4 h-4" />Add transaction</Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>Add Transaction</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Input {...register('description')} placeholder="e.g. Tesco weekly shop" />
            {errors.description && <p className="text-xs text-[var(--accent-red)]">{String(errors.description.message)}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Amount</Label>
            <Input type="number" step="0.01" min="0.01" {...register('amount')} placeholder="0.00" />
            {errors.amount && <p className="text-xs text-[var(--accent-red)]">{String(errors.amount.message)}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Date</Label>
            <Input type="date" {...register('transaction_date')} />
          </div>
          {categories.length > 0 && (
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select onValueChange={(v) => {
                const cat = categories.find((c) => c.id === v)
                if (cat) {
                  setValue('category_id', v)
                  setValue('category', cat.name)
                }
              }}>
                <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.emoji} {c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" className="flex-1" disabled={isSubmitting}>Add</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default function TransactionsPage() {
  const [page, setPage] = useState(0)
  const pageSize = 20
  const { data, isLoading, refetch } = useTransactions({ page, pageSize })
  const { data: budget } = useCurrentBudget()
  const { data: profile } = useProfile()
  const { data: connections } = useBankConnections()
  const { mutate: syncBank } = useSyncBank()
  const qc = useQueryClient()
  const currency = profile?.currency ?? 'GBP'
  const categories = budget?.budget_categories ?? []

  // Read ?bank_connected and ?imported from URL after OAuth callback
  const searchParams = useSearchParams()
  const router = useRouter()
  const bankConnected = searchParams.get('bank_connected')
  const bankName = searchParams.get('bank')
  const imported = searchParams.get('imported')
  const bankError = searchParams.get('bank_error')
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    if (bankConnected) {
      setSuccessMsg(
        `${bankName ? decodeURIComponent(bankName) : 'Bank'} connected!${imported ? ` ${imported} transaction${Number(imported) !== 1 ? 's' : ''} imported.` : ''}`
      )
      // Clean up URL
      const url = new URL(window.location.href)
      url.searchParams.delete('bank_connected')
      url.searchParams.delete('bank')
      url.searchParams.delete('imported')
      router.replace(url.pathname)
    }
    if (bankError) {
      setErrorMsg(bankError === 'not_linked' ? 'Bank connection was not completed. Please try again.' : `Connection failed: ${decodeURIComponent(bankError)}`)
      const url = new URL(window.location.href)
      url.searchParams.delete('bank_error')
      router.replace(url.pathname)
    }
  }, [bankConnected, bankError, bankName, imported, router])

  // Auto-sync if any connection is stale (>30 min)
  useEffect(() => {
    if (!connections?.length) return
    const stale = connections.some((c) => {
      if (!c.last_synced_at) return true
      return Date.now() - new Date(c.last_synced_at).getTime() > 30 * 60 * 1000
    })
    if (stale) syncBank()
  }, [connections, syncBank])

  function onUpdate() {
    qc.invalidateQueries({ queryKey: ['transactions'] })
    refetch()
  }

  const totalPages = data ? Math.ceil(data.count / pageSize) : 0

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-[var(--text-primary)]">Transactions</h1>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">{data?.count ?? 0} total</p>
        </div>
        <AddTransactionModal
          budgetId={budget?.id}
          categories={categories.map((c) => ({ id: c.id, name: c.name, emoji: c.emoji }))}
          onCreated={onUpdate}
        />
      </div>

      {/* Bank connection card */}
      <BankConnectionCard
        successMessage={successMsg}
      />

      {/* Error banner */}
      {errorMsg && (
        <div className="text-xs text-[var(--accent-red)] bg-[rgba(239,68,68,0.08)] rounded-lg px-3 py-2">
          {errorMsg}
        </div>
      )}

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-4 space-y-2">
              {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-md" />)}
            </div>
          ) : !data?.data.length ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <ArrowLeftRight className="w-8 h-8 text-[var(--text-muted)]" />
              <p className="text-sm text-[var(--text-muted)]">No transactions yet</p>
              <AddTransactionModal budgetId={budget?.id} categories={categories.map((c) => ({ id: c.id, name: c.name, emoji: c.emoji }))} onCreated={onUpdate} />
            </div>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {data.data.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between px-5 py-3 hover:bg-[var(--bg-card-hover)] transition-colors group">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-[var(--bg-surface)] flex items-center justify-center text-sm shrink-0">
                      {categories.find((c) => c.id === tx.category_id)?.emoji ?? '💸'}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm text-[var(--text-primary)] truncate">{tx.description || tx.note || tx.category}</p>
                      <p className="text-xs text-[var(--text-muted)]">{formatDate(tx.transaction_date)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-semibold text-[var(--accent-red)] font-tabular">
                      -{formatCurrency(tx.amount, currency)}
                    </span>
                    <button
                      onClick={async () => { await deleteTransaction(tx.id); onUpdate() }}
                      className="opacity-0 group-hover:opacity-100 p-1 text-[var(--text-muted)] hover:text-[var(--accent-red)] transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}>Previous</Button>
          <span className="text-xs text-[var(--text-muted)]">{page + 1} / {totalPages}</span>
          <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}>Next</Button>
        </div>
      )}
    </div>
  )
}
