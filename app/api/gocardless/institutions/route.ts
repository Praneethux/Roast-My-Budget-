import { NextResponse } from 'next/server'
import { listInstitutions } from '@/lib/gocardless'

// Simple in-process cache — institutions rarely change
let cache: { data: Awaited<ReturnType<typeof listInstitutions>>; ts: number } | null = null
const CACHE_TTL_MS = 60 * 60 * 1000 // 1 hour

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const country = (searchParams.get('country') ?? 'GB').toUpperCase()

    if (!cache || Date.now() - cache.ts > CACHE_TTL_MS) {
      const institutions = await listInstitutions(country)
      cache = { data: institutions, ts: Date.now() }
    }

    return NextResponse.json({ institutions: cache.data })
  } catch (err) {
    console.error('[gocardless/institutions]', err)
    return NextResponse.json({ error: 'Failed to fetch institutions' }, { status: 500 })
  }
}
