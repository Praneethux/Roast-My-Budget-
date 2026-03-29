/**
 * GoCardless Bank Account Data API client
 * https://developer.gocardless.com/bank-account-data/overview
 *
 * Token caching: reads/writes a singleton row in `gocardless_tokens` (id=1)
 * using the service-role key so it bypasses RLS. Never exposed to the browser.
 */

import { createClient as createSupabaseClient } from '@supabase/supabase-js'

const GC_BASE = 'https://bankaccountdata.gocardless.com/api/v2'

// ── Types ─────────────────────────────────────────────────────────────────────

export type GCInstitution = {
  id: string
  name: string
  bic: string
  transaction_total_days: string
  countries: string[]
  logo: string
}

export type GCRequisition = {
  id: string
  status: string      // CR | LN | EX | RJ | UA | GA | SA
  link: string
  accounts: string[]
  reference: string
  institution_id: string
}

export type GCAccountDetails = {
  account: {
    resourceId: string
    iban?: string
    currency: string
    name?: string
    product?: string
    cashAccountType?: string
  }
}

export type GCTransaction = {
  transactionId: string
  bookingDate: string
  valueDate?: string
  transactionAmount: {
    amount: string
    currency: string
  }
  creditorName?: string
  debtorName?: string
  remittanceInformationUnstructured?: string
  remittanceInformationStructured?: string
  proprietaryBankTransactionCode?: string
}

export type GCTransactionsResponse = {
  transactions: {
    booked: GCTransaction[]
    pending: GCTransaction[]
  }
}

// ── Admin Supabase client (service-role, server-side only) ─────────────────────

function getAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  )
}

// ── Token management ──────────────────────────────────────────────────────────

async function fetchFreshTokens(): Promise<{ access: string; refresh: string; accessExpires: Date; refreshExpires: Date }> {
  const res = await fetch(`${GC_BASE}/token/new/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      secret_id: process.env.GOCARDLESS_SECRET_ID!,
      secret_key: process.env.GOCARDLESS_SECRET_KEY!,
    }),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`GoCardless auth failed: ${res.status} ${text}`)
  }
  const data = await res.json()
  // access_expires and refresh_expires are seconds-from-now values
  const now = Date.now()
  return {
    access: data.access,
    refresh: data.refresh,
    accessExpires: new Date(now + data.access_expires * 1000),
    refreshExpires: new Date(now + data.refresh_expires * 1000),
  }
}

async function refreshAccessToken(refreshToken: string): Promise<{ access: string; accessExpires: Date }> {
  const res = await fetch(`${GC_BASE}/token/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh: refreshToken }),
  })
  if (!res.ok) throw new Error(`GoCardless token refresh failed: ${res.status}`)
  const data = await res.json()
  return {
    access: data.access,
    accessExpires: new Date(Date.now() + data.access_expires * 1000),
  }
}

export async function getAccessToken(): Promise<string> {
  const admin = getAdminClient()
  const fiveMinFromNow = new Date(Date.now() + 5 * 60 * 1000).toISOString()

  // Try reading cached token
  const { data: cached } = await admin
    .from('gocardless_tokens')
    .select('*')
    .eq('id', 1)
    .single()

  if (cached) {
    // Still valid for >5 min?
    if (new Date(cached.access_expires) > new Date(fiveMinFromNow)) {
      return cached.access_token
    }
    // Can we refresh?
    if (new Date(cached.refresh_expires) > new Date()) {
      try {
        const { access, accessExpires } = await refreshAccessToken(cached.refresh_token)
        await admin.from('gocardless_tokens').update({
          access_token: access,
          access_expires: accessExpires.toISOString(),
          updated_at: new Date().toISOString(),
        }).eq('id', 1)
        return access
      } catch {
        // Fall through to fresh auth
      }
    }
  }

  // Authenticate fresh
  const tokens = await fetchFreshTokens()
  await admin.from('gocardless_tokens').upsert({
    id: 1,
    access_token: tokens.access,
    refresh_token: tokens.refresh,
    access_expires: tokens.accessExpires.toISOString(),
    refresh_expires: tokens.refreshExpires.toISOString(),
    updated_at: new Date().toISOString(),
  })
  return tokens.access
}

// ── Helper ────────────────────────────────────────────────────────────────────

async function gcFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const token = await getAccessToken()
  const res = await fetch(`${GC_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options?.headers ?? {}),
    },
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`GoCardless ${options?.method ?? 'GET'} ${path} → ${res.status}: ${text}`)
  }
  return res.json() as Promise<T>
}

// ── API functions ──────────────────────────────────────────────────────────────

export async function listInstitutions(country = 'GB'): Promise<GCInstitution[]> {
  return gcFetch<GCInstitution[]>(`/institutions/?country=${country}`)
}

export async function createEndUserAgreement(institutionId: string) {
  return gcFetch<{ id: string; created: string }>('/agreements/enduser/', {
    method: 'POST',
    body: JSON.stringify({
      institution_id: institutionId,
      max_historical_days: 90,
      access_valid_for_days: 90,
      access_scope: ['balances', 'details', 'transactions'],
    }),
  })
}

export async function createRequisition(
  institutionId: string,
  redirectUri: string,
  reference: string,
  agreementId: string,
): Promise<GCRequisition> {
  return gcFetch<GCRequisition>('/requisitions/', {
    method: 'POST',
    body: JSON.stringify({
      institution_id: institutionId,
      redirect: redirectUri,
      reference,
      agreement: agreementId,
      user_language: 'EN',
    }),
  })
}

export async function getRequisition(requisitionId: string): Promise<GCRequisition> {
  return gcFetch<GCRequisition>(`/requisitions/${requisitionId}/`)
}

export async function getAccountDetails(accountId: string): Promise<GCAccountDetails> {
  return gcFetch<GCAccountDetails>(`/accounts/${accountId}/details/`)
}

export async function getAccountTransactions(
  accountId: string,
  dateFrom?: string,
): Promise<GCTransactionsResponse> {
  const params = dateFrom ? `?date_from=${dateFrom}` : ''
  return gcFetch<GCTransactionsResponse>(`/accounts/${accountId}/transactions/${params}`)
}

// ── Transaction mapper ─────────────────────────────────────────────────────────

export function mapGCTransaction(
  gcTx: GCTransaction,
  userId: string,
) {
  const rawAmount = parseFloat(gcTx.transactionAmount.amount)
  const isCredit = rawAmount > 0
  const description =
    gcTx.creditorName ??
    gcTx.debtorName ??
    gcTx.remittanceInformationUnstructured ??
    gcTx.remittanceInformationStructured ??
    'Bank transaction'

  return {
    user_id: userId,
    amount: Math.abs(rawAmount),
    description: description.slice(0, 200),
    category: isCredit ? 'Income' : 'Uncategorised',
    transaction_date: gcTx.bookingDate,
    source: 'gocardless' as const,
    external_id: gcTx.transactionId,
    mood: 'neutral' as const,
    is_recurring: false,
    note: null,
    budget_id: null,
    category_id: null,
  }
}
