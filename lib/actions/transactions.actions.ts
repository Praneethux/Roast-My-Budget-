'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import {
  createTransactionSchema,
  updateTransactionSchema,
  type CreateTransactionInput,
  type UpdateTransactionInput,
} from '@/lib/validations/transaction.schema'

async function getUser() {
  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) throw new Error('Unauthorised')
  return { supabase, user }
}

export async function createTransaction(input: CreateTransactionInput) {
  const parsed = createTransactionSchema.safeParse(input)
  if (!parsed.success) return { data: null, error: parsed.error.flatten() }

  const { supabase, user } = await getUser()
  const { data, error } = await supabase
    .from('transactions')
    .insert({
      ...parsed.data,
      user_id: user.id,
      mood: 'neutral',     // legacy field — kept for compatibility
    })
    .select()
    .single()

  if (!error) {
    await supabase.rpc('record_activity', { p_user_id: user.id })
  }

  revalidatePath('/transactions')
  revalidatePath('/budget')
  revalidatePath('/dashboard')
  return { data, error: error?.message }
}

export async function updateTransaction(id: string, input: UpdateTransactionInput) {
  const parsed = updateTransactionSchema.safeParse(input)
  if (!parsed.success) return { data: null, error: parsed.error.flatten() }

  const { supabase } = await getUser()
  const { data, error } = await supabase
    .from('transactions')
    .update(parsed.data)
    .eq('id', id)
    .select()
    .single()

  revalidatePath('/transactions')
  revalidatePath('/budget')
  return { data, error: error?.message }
}

export async function deleteTransaction(id: string) {
  const { supabase } = await getUser()
  const { error } = await supabase.from('transactions').delete().eq('id', id)
  revalidatePath('/transactions')
  revalidatePath('/budget')
  return { error: error?.message }
}

export async function bulkCreateBankTransactions(
  rows: {
    user_id: string
    amount: number
    description: string
    category: string
    transaction_date: string
    source: string
    external_id: string
    mood: string
    is_recurring: boolean
    note: string | null
    budget_id: string | null
    category_id: string | null
  }[]
) {
  const { supabase } = await getUser()
  if (!rows.length) return { count: 0, error: null }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase.from('transactions') as any)
    .upsert(rows, { onConflict: 'user_id,external_id', ignoreDuplicates: true })
    .select('id')

  revalidatePath('/transactions')
  revalidatePath('/budget')
  return { count: data?.length ?? 0, error: error?.message ?? null }
}

export async function bulkCreateTransactions(rows: CreateTransactionInput[]) {
  const { supabase, user } = await getUser()

  const valid = rows
    .map((r) => createTransactionSchema.safeParse(r))
    .filter((r) => r.success)
    .map((r) => ({ ...(r as { success: true; data: CreateTransactionInput }).data, user_id: user.id, mood: 'neutral' }))

  if (valid.length === 0) return { count: 0, error: 'No valid rows' }

  const { data, error } = await supabase.from('transactions').insert(valid).select()
  revalidatePath('/transactions')
  revalidatePath('/budget')
  return { count: data?.length ?? 0, error: error?.message }
}
