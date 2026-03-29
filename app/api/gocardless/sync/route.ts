import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { getAccountTransactions, mapGCTransaction } from '@/lib/gocardless'

function getAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  )
}

export async function POST() {
  try {
    // Auth check
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })

    const admin = getAdminClient()

    // Fetch all active connections for this user
    const { data: connections, error: connErr } = await admin
      .from('bank_connections')
      .select('*')
      .eq('user_id', user.id)
      .eq('status', 'active')

    if (connErr) throw connErr
    if (!connections?.length) return NextResponse.json({ imported: 0, skipped: 0 })

    let totalImported = 0
    let totalSkipped = 0

    for (const conn of connections) {
      try {
        // Use last_synced_at - 2 days as dateFrom to handle gaps
        let dateFrom: string | undefined
        if (conn.last_synced_at) {
          const d = new Date(conn.last_synced_at)
          d.setDate(d.getDate() - 2)
          dateFrom = d.toISOString().split('T')[0]
        }

        const txData = await getAccountTransactions(conn.account_id, dateFrom)
        const booked = txData.transactions?.booked ?? []

        if (booked.length > 0) {
          const rows = booked
            .filter((t) => t.transactionId)
            .map((t) => mapGCTransaction(t, user.id))

          // Count how many already exist (to report skipped)
          const externalIds = rows.map((r) => r.external_id)
          const { count: existingCount } = await admin
            .from('transactions')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', user.id)
            .in('external_id', externalIds)

          const { data: inserted } = await admin
            .from('transactions')
            .upsert(rows, { onConflict: 'user_id,external_id', ignoreDuplicates: true })
            .select('id')

          const importedCount = inserted?.length ?? 0
          totalImported += importedCount
          totalSkipped += (existingCount ?? 0)
        }

        await admin
          .from('bank_connections')
          .update({ last_synced_at: new Date().toISOString() })
          .eq('id', conn.id)
      } catch (connErr) {
        console.error(`[gocardless/sync] error for account ${conn.account_id}:`, connErr)
        // Continue with other accounts
      }
    }

    return NextResponse.json({ imported: totalImported, skipped: totalSkipped })
  } catch (err) {
    console.error('[gocardless/sync]', err)
    return NextResponse.json({ error: 'Sync failed' }, { status: 500 })
  }
}
