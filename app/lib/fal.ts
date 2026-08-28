const FAL_SUBMIT_URL = 'https://queue.fal.run/fal-ai/veo3.1/fast'

export interface FalSubmitResponse {
  request_id: string
  status_url: string
  response_url: string
}

export async function submitVideo(prompt: string): Promise<FalSubmitResponse> {
  const apiKey = requireFalKey()

  const res = await fetch(FAL_SUBMIT_URL, {
    method: 'POST',
    headers: {
      Authorization: `Key ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      prompt,
      aspect_ratio: '9:16',
      duration: '8s',
      resolution: '720p',
      generate_audio: true,
    }),
  })

  if (!res.ok) {
    throw new Error(`fal submit failed: ${res.status} ${await res.text()}`)
  }

  return res.json()
}

export async function fetchStatus(statusUrl: string): Promise<{ status: string }> {
  const apiKey = requireFalKey()

  const res = await fetch(statusUrl, {
    headers: { Authorization: `Key ${apiKey}` },
  })

  if (!res.ok) {
    throw new Error(`fal status failed: ${res.status} ${await res.text()}`)
  }

  return res.json()
}

export async function fetchResult(responseUrl: string): Promise<{ video?: { url: string } }> {
  const apiKey = requireFalKey()

  const res = await fetch(responseUrl, {
    headers: { Authorization: `Key ${apiKey}` },
  })

  if (!res.ok) {
    throw new Error(`fal result failed: ${res.status} ${await res.text()}`)
  }

  return res.json()
}

function requireFalKey(): string {
  const apiKey = process.env.FAL_KEY
  if (!apiKey) throw new Error('FAL_KEY is not set')
  return apiKey
}
