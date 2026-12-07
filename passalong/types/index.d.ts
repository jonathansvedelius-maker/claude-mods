export type Phase = 'offer' | 'queued' | 'reading' | 'writing' | 'saving' | 'ready' | 'starting' | 'started' | 'failed'

/** The band above the prompt; null when it is hidden. */
export type Run = {
  phase: Phase
  /** Context tokens when the band opened. */
  tokens: number
  /** The project folder's name, shown as the goal of the relay. */
  project: string
  /** The handoff's own title, once written. */
  title: string
  words: number
  /** The saved file, with forward slashes. */
  path: string
  /** No model wrote it: a plain list drawn from the transcript. */
  isDraft: boolean
  /** One line under the drawing: what happened, or what to do. */
  note: string
  /** What the safety check found in the handoff; a start waits for a look when there is any. */
  flags?: string[]
  /** Where the chat read what others wrote. */
  sources?: string[]
  /** The user has opened the handoff to look. */
  isReviewed?: boolean
  /** How long the writing usually takes, in seconds; set as it starts. */
  estimate?: number
}

declare module 'claude-code' {
  interface PluginState {
    passalong: { run: Run | null; text: string; seconds: number }
  }
}
