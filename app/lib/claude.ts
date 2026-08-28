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

Work through these steps in order:

1. Restate the feature in plain language a 12-year-old would understand. No jargon, no acronyms, no clinical or technical terms. ("auto-generated SOAP notes from session audio" becomes "the notes a therapist writes after a session, written automatically.")
2. Pick a talking animal whose nature ironically or aptly matches that plain-language version (a parrot for something that repeats what it hears, because parrots repeat what they hear). The connection between the animal and the feature IS the joke — make it land.
3. Write ONE spoken line for that animal. The line MUST do BOTH of the following, or it fails:
   - Say what the feature actually does, in plain terms a stranger with zero context could understand.
   - Land the joke through the animal's nature.
   The structure that works: the animal's trait is the setup, and the feature is the punchline — but the punchline has to actually state the feature, not just gesture at the animal's personality.

   GOOD — funny AND informative:
   Parrot, transcription: "I repeat what I hear. JotPsych writes down your whole session, automatically."
   Elephant, session history: "I never forget. Now every past session is right there in your notes."

   BAD — funny but says nothing about the feature:
   "I take great notes. Mostly just 'who' though."
   "I build treatment plans now."

   Test before finalizing: if someone watched the video knowing nothing about the product, could they say what the feature does from the line alone? If not, rewrite it.

   Built on the plain-language version from step 1, NOT the original jargon. ${MAX_LINE_WORDS} words or fewer, sayable in 8 seconds. Do not invent specific product facts about JotPsych (no fake stats, integrations, or claims).
4. Describe a concrete, visual scene for the video: a specific setting and a specific physical action the animal is doing. The video model can only film what you describe — give it something to point a camera at, not an abstract idea.

Respond with ONLY this JSON and nothing else:
{"plainLanguage": "<step 1 restatement>", "animal": "<animal name>", "line": "<the spoken line from step 3>", "videoPrompt": "<step 4 scene description>\\nSample Dialogue:\\n<Animal>: \\"<the line>\\""}`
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
