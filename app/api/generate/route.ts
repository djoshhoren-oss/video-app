import { NextRequest, NextResponse } from 'next/server'
import { generateScript } from '@/app/lib/claude'
import { submitVideo } from '@/app/lib/fal'
import type { GenerateResponseBody } from '@/app/lib/types'

export async function POST(request: NextRequest) {
  let feature: string
  try {
    const body = await request.json()
    feature = typeof body?.feature === 'string' ? body.feature.trim() : ''
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  if (!feature) {
    return NextResponse.json({ error: 'feature is required' }, { status: 400 })
  }

  const script = await generateScript(feature)

  let submission
  try {
    submission = await submitVideo(script.videoPrompt)
  } catch (err) {
    console.error('fal submit failed', err)
    return NextResponse.json({ error: 'Failed to submit video generation job' }, { status: 502 })
  }

  const body: GenerateResponseBody = {
    requestId: submission.request_id,
    statusUrl: submission.status_url,
    responseUrl: submission.response_url,
    animal: script.animal,
    line: script.line,
  }

  return NextResponse.json(body)
}
