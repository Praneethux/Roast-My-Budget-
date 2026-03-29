import { NextResponse } from 'next/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import {
  getRequisition,
  getAccountDetails,
  getAccountTransactions,
  mapGCTransaction,
} from '@/lib/gocardless'

function getAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  )
}

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? `https://${process.env.VERCEL_URL}`

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const ref = searchParams.get('ref')
  // GoCardless also sends 'error' param on user cancellation
  const gcError = searchParams.get('error')

  if (gcError) {
    return NextResponse.redirect(`${APP_URL}/transactions?bank_error=${encodeURIComponent(gcError)}`)
  }

  if (!ref) {
    return NextResponse.redirect(`${APP_URL}/transactions?bank_error=missing_ref`)
  }

  const admin = getAdminClient()

  try {
    // Look up the pending bank_connection to get user_id
    const { data: pendingConn } = await admin
      .from('bank_connections')
      .select('*')
      .eq('requisition_id', ref)
      .eq('status', 'pending')
      .single()

    if (!pendingConn) {
      return NextResponse.redirect(`${APP_URL}/transactions?bank_error=not_found`)
    }

    const userId = pendingConn.user_id

    // Fetch requisition to get account IDs
    const requisition = await getRequisition(ref)

    if (requisition.status !== 'LN' || !requisition.accounts?.length) {
      await admin
        .from('bank_connections')
        .update({ status: 'error' })
        .eq('requisition_id', ref)
      return NextResponse.redirect(`${APP_URL}/transactions?bank_error=not_linked`)
    }

    let totalImported = 0

    // Process each linked account
    for (const accountId of requisition.accounts) {
      // Get account details
      let accountName: string | null = null
      let iban: string | null = null
      try {
        const details = await getAccountDetails(accountId)
        accountName = details.account?.name ?? details.account?.product ?? null
        iban = details.account?.iban ?? null
      } catch {
        // Non-fatal — proceed without details
      }

      // Upsert the connection row — first account updates the pending row, extras are inserted
      if (accountId === requisition.accounts[0]) {
        await admin
          .from('bank_connections')
          .update({
            account_id: accountId,
            account_name: accountName,
            iban,
            status: 'active',
            last_synced_at: null,
          })
          .eq('requisition_id', ref)
          .eq('user_id', userId)
      } else {
        // Additional accounts (e.g. joint account) — insert new rows
        await admin.from('bank_connections').insert({
          user_id: userId,
          institution_id: pendingConn.institution_id,
          institution_name: pendingConn.institution_name,
          institution_logo: pendingConn.institution_logo,
          requisition_id: ref,
          account_id: accountId,
          account_name: accountName,
          iban,
          status: 'active',
        })
      }

      // Sync transactions for this account (90 days)
      try {
        const txData = await getAccountTransactions(accountId)
        const booked = txData.transactions?.booked ?? []

        if (booked.length > 0) {
          const rows = booked
            .filter((t) => t.transactionId) // only booked with stable IDs
            .map((t) => mapGCTransaction(t, userId))

          // Bulk upsert — ON CONFLICT (user_id, external_id) DO NOTHING
          const { data: inserted } = await admin
            .from('transactions')
            .upsert(rows, { onConflict: 'user_id,external_id', ignoreDuplicates: true })
            .select('id')

          totalImported += inserted?.length ?? 0

          // Update last_synced_at
          await admin
            .from('bank_connections')
            .update({ last_synced_at: new Date().toISOString() })
            .eq('account_id', accountId)
        } else {
          await admin
            .from('bank_connections')
            .update({ last_synced_at: new Date().toISOString() })
            .eq('account_id', accountId)
        }
      } catch (syncErr) {
        console.error(`[gocardless/callback] sync error for account ${accountId}:`, syncErr)
        // Non-fatal — connection is still active
      }
    }

    const bankName = encodeURIComponent(pendingConn.institution_name)
    return NextResponse.redirect(
      `${APP_URL}/transactions?bank_connected=true&bank=${bankName}&imported=${totalImported}`
    )
  } catch (err) {
    console.error('[gocardless/callback]', err)
    return NextResponse.redirect(`${APP_URL}/transactions?bank_error=server_error`)
  }
}
