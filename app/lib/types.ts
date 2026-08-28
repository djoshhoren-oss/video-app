export interface ScriptResult {
  animal: string
  line: string
  videoPrompt: string
}

export interface GenerateResponseBody {
  requestId: string
  statusUrl: string
  responseUrl: string
  animal: string
  line: string
}

export type StatusResponseBody =
  | { status: 'pending' }
  | { status: 'completed'; videoUrl: string }
