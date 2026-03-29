import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import {
  listInstitutions,
  createEndUserAgreement,
  createRequisition,
} from '@/lib/gocardless'

function getAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  )
}

export async function POST(request: Request) {
  try {
    // Auth check
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })

    const body = await request.json()
    const { institutionId } = body
    if (!institutionId) return NextResponse.json({ error: 'institutionId required' }, { status: 400 })

    // Resolve institution name + logo
    const institutions = await listInstitutions('GB')
    const institution = institutions.find((i) => i.id === institutionId)
    if (!institution) return NextResponse.json({ error: 'Institution not found' }, { status: 404 })

    // Create end-user agreement (90 days history + access)
    const agreement = await createEndUserAgreement(institutionId)

    // Build redirect URI — points back to our callback route
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? `https://${process.env.VERCEL_URL}`
    const reference = `${user.id}-${Date.now()}`
    const redirectUri = `${appUrl}/api/gocardless/callback`

    // Create requisition
    const requisition = await createRequisition(
      institutionId,
      redirectUri,
      reference,
      agreement.id,
    )

    // Insert placeholder connection row (status=pending)
    const admin = getAdminClient()
    await admin.from('bank_connections').insert({
      user_id: user.id,
      institution_id: institutionId,
      institution_name: institution.name,
      institution_logo: institution.logo,
      requisition_id: requisition.id,
      account_id: 'pending',   // will be updated in callback
      status: 'pending',
    })

    return NextResponse.json({ link: requisition.link })
  } catch (err) {
    console.error('[gocardless/connect]', err)
    return NextResponse.json({ error: 'Failed to initiate bank connection' }, { status: 500 })
  }
}
