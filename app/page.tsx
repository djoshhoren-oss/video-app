'use client'

import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import type { GenerateResponseBody, StatusResponseBody } from '@/app/lib/types'

const POLL_INTERVAL_MS = 5000
const MAX_POLL_ATTEMPTS = 36

type Phase = 'idle' | 'generating' | 'done' | 'error'

function withIndefiniteArticle(noun: string) {
  return /^[aeiou]/i.test(noun) ? `An ${noun}` : `A ${noun}`
}

export default function Home() {
  const [feature, setFeature] = useState('')
  const [phase, setPhase] = useState<Phase>('idle')
  const [animal, setAnimal] = useState('')
  const [line, setLine] = useState('')
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)

  const elapsedTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const pollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (elapsedTimerRef.current) clearInterval(elapsedTimerRef.current)
      if (pollTimeoutRef.current) clearTimeout(pollTimeoutRef.current)
    }
  }, [])

  function stopElapsedTimer() {
    if (elapsedTimerRef.current) {
      clearInterval(elapsedTimerRef.current)
      elapsedTimerRef.current = null
    }
  }

  function pollStatus(statusUrl: string, responseUrl: string, attempt: number) {
    pollTimeoutRef.current = setTimeout(async () => {
      if (!mountedRef.current) return

      if (attempt >= MAX_POLL_ATTEMPTS) {
        stopElapsedTimer()
        setPhase('error')
        setErrorMsg('Timed out waiting for the video after 3 minutes.')
        return
      }

      try {
        const res = await fetch(
          `/api/status?statusUrl=${encodeURIComponent(statusUrl)}&responseUrl=${encodeURIComponent(responseUrl)}`
        )
        const data: StatusResponseBody | { error: string } = await res.json()

        if (!mountedRef.current) return

        if (!res.ok || 'error' in data) {
          stopElapsedTimer()
          setPhase('error')
          setErrorMsg('error' in data ? data.error : 'Failed to check status.')
          return
        }

        if (data.status === 'completed') {
          stopElapsedTimer()
          setVideoUrl(data.videoUrl)
          setPhase('done')
          return
        }

        pollStatus(statusUrl, responseUrl, attempt + 1)
      } catch {
        if (!mountedRef.current) return
        stopElapsedTimer()
        setPhase('error')
        setErrorMsg('Failed to check status.')
      }
    }, POLL_INTERVAL_MS)
  }

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!feature.trim() || phase === 'generating') return

    setPhase('generating')
    setErrorMsg(null)
    setVideoUrl(null)
    setAnimal('')
    setLine('')
    setCurrentTime(0)
    setDuration(0)
    setElapsed(0)

    elapsedTimerRef.current = setInterval(() => {
      setElapsed((s) => s + 1)
    }, 1000)

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feature: feature.trim() }),
      })
      const data: GenerateResponseBody | { error: string } = await res.json()

      if (!mountedRef.current) return

      if (!res.ok || 'error' in data) {
        stopElapsedTimer()
        setPhase('error')
        setErrorMsg('error' in data ? data.error : 'Failed to start generation.')
        return
      }

      setAnimal(data.animal)
      setLine(data.line)
      pollStatus(data.statusUrl, data.responseUrl, 0)
    } catch {
      if (!mountedRef.current) return
      stopElapsedTimer()
      setPhase('error')
      setErrorMsg('Failed to start generation.')
    }
  }

  const showSubtitle =
    phase === 'done' && duration > 0 && currentTime > 0 && currentTime < duration - 0.1

  return (
    <div className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-12 dark:bg-black">
      <main className="flex w-full max-w-xs flex-col items-center gap-6">
        <form onSubmit={handleSubmit} className="flex w-full gap-2">
          <input
            type="text"
            value={feature}
            onChange={(e) => setFeature(e.target.value)}
            disabled={phase === 'generating'}
            placeholder="Describe a feature..."
            className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm text-zinc-900 outline-none focus:border-brand disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          />
          <button
            type="submit"
            disabled={phase === 'generating' || !feature.trim()}
            className="shrink-0 rounded-lg bg-brand px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            Go
          </button>
        </form>

        {phase === 'generating' && (
          <div className="flex flex-col items-center gap-1 text-center">
            {animal && (
              <p className="text-sm font-semibold text-brand">
                {withIndefiniteArticle(animal)} is recording your video…
              </p>
            )}
            {line && (
              <p className="text-sm text-zinc-500 dark:text-zinc-400">&ldquo;{line}&rdquo;</p>
            )}
            <p className="text-xs text-zinc-400 dark:text-zinc-500">{elapsed}s</p>
          </div>
        )}

        {phase === 'error' && errorMsg && (
          <p className="text-center text-sm text-red-600 dark:text-red-400">{errorMsg}</p>
        )}

        <div className="w-full rounded-2xl border-4 border-brand p-2">
          <div className="relative aspect-[9/16] w-full overflow-hidden rounded-xl bg-black">
            {videoUrl ? (
              <video
                src={videoUrl}
                controls
                playsInline
                className="h-full w-full"
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
                onEnded={() => setCurrentTime(0)}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center px-4 text-center text-sm text-zinc-500">
                Your video will appear here
              </div>
            )}

            {showSubtitle && (
              <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3">
                <span className="rounded-md bg-black/70 px-3 py-1 text-center text-sm font-medium text-white">
                  {line}
                </span>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
