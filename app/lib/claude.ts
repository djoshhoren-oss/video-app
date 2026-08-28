import type { ScriptResult } from './types'

const CLAUDE_MODEL = 'claude-sonnet-4-5-20250929'
const CLAUDE_ENDPOINT = 'https://api.anthropic.com/v1/messages'
const MAX_LINE_WORDS = 20

export async function generateScript(feature: string): Promise<ScriptResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) return fallbackScript(feature)

  try {
    const res = await fetch(CLAUDE_ENDPOINT, {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: CLAUDE_MODEL,
        max_tokens: 500,
        messages: [{ role: 'user', content: buildPrompt(feature) }],
      }),
    })

    if (!res.ok) return fallbackScript(feature)

    const data = await res.json()
    const text = data?.content?.[0]?.text
    if (typeof text !== 'string') return fallbackScript(feature)

    const parsed = JSON.parse(extractJson(text))
    if (
      typeof parsed.animal !== 'string' ||
      typeof parsed.line !== 'string' ||
      typeof parsed.videoPrompt !== 'string'
    ) {
      return fallbackScript(feature)
    }

    return {
      animal: parsed.animal,
      line: clampWords(parsed.line, MAX_LINE_WORDS),
      videoPrompt: parsed.videoPrompt,
    }
  } catch {
    return fallbackScript(feature)
  }
}

function buildPrompt(feature: string): string {
  return `You are writing a script for a short, fun, funny 8-second vertical AI video advertising a feature of JotPsych, a clinical documentation product for therapists.

Feature description from the user: "${feature}"

Pick a talking animal to deliver the line. Write ONE spoken line describing the feature in a fun, light, funny way, WITHOUT inventing specific product facts (no fake stats, integrations, or claims). The line must be ${MAX_LINE_WORDS} words or fewer so it fits in 8 seconds of speech.

Respond with ONLY this JSON and nothing else:
{"animal": "<animal name>", "line": "<the spoken line>", "videoPrompt": "<one or two sentence description of the animal and setting>\\nSample Dialogue:\\n<Animal>: \\"<the line>\\""}`
}

function extractJson(text: string): string {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start === -1 || end === -1 || end < start) return text
  return text.slice(start, end + 1)
}

function clampWords(text: string, max: number): string {
  const trimmed = text.trim()
  const words = trimmed.split(/\s+/)
  return words.length <= max ? trimmed : words.slice(0, max).join(' ')
}

function fallbackScript(feature: string): ScriptResult {
  const line = clampWords(`I heard JotPsych just added ${feature}. Iconic behavior, honestly.`, MAX_LINE_WORDS)
  return {
    animal: 'raccoon',
    line,
    videoPrompt: `A scrappy, enthusiastic raccoon wearing tiny glasses sits at a cluttered desk in a cozy office, gesturing with its paws as it talks to camera.\nSample Dialogue:\nRaccoon: "${line}"`,
  }
}
