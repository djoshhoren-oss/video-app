import { NextRequest, NextResponse } from 'next/server'
import { fetchStatus, fetchResult } from '@/app/lib/fal'
import type { StatusResponseBody } from '@/app/lib/types'

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const statusUrl = searchParams.get('statusUrl')
  const responseUrl = searchParams.get('responseUrl')

  if (!statusUrl || !responseUrl) {
    return NextResponse.json({ error: 'statusUrl and responseUrl are required' }, { status: 400 })
  }

  let statusData: { status: string }
  try {
    statusData = await fetchStatus(statusUrl)
  } catch (err) {
    console.error('fal status check failed', err)
    return NextResponse.json({ error: 'Failed to check status' }, { status: 502 })
  }

  if (statusData.status !== 'COMPLETED') {
    const body: StatusResponseBody = { status: 'pending' }
    return NextResponse.json(body)
  }

  let result: { video?: { url: string } }
  try {
    result = await fetchResult(responseUrl)
  } catch (err) {
    console.error('fal result fetch failed', err)
    return NextResponse.json({ error: 'Failed to fetch result' }, { status: 502 })
  }

  const videoUrl = result?.video?.url
  if (!videoUrl) {
    return NextResponse.json({ error: 'No video URL in result' }, { status: 502 })
  }

  const body: StatusResponseBody = { status: 'completed', videoUrl }
  return NextResponse.json(body)
}
