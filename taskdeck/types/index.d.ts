export type TaskKind = 'agent' | 'shell' | 'monitor'

export type TaskStatus =
  | 'pending'
  | 'running'
  | 'waiting'
  | 'idle'
  | 'completed'
  | 'failed'
  | 'killed'

/** What a tool call does, as a tick on an agent's bar. */
export type ToolSort = 'r' | 's' | 'e' | 'b' | 'o'

export type Task = {
  /** The engine's id: agent id or background task id. */
  id: string
  kind: TaskKind
  title: string
  detail?: string
  status: TaskStatus
  startedAt: number
  endedAt?: number
  /** A localhost port the task serves on, from its command or its output. */
  port?: number
  /** Where a background shell writes its output. */
  outputPath?: string
  /** The last line the task printed. */
  lastLine?: string
  /** The last few lines it printed, oldest first: what a failure shows. */
  tail?: string[]
  /** The exit code its notification named, when it named one. */
  exitCode?: number
}

/** What the deck learns about a task beyond its record: kept apart so a poll never drops it. */
export type Extra = {
  /** What an agent is doing right now ("Reading register.tsx"). */
  activity?: string
  /** Tool calls the agent has made. */
  tools?: number
  /** When each tool call came, and its sort: r read, s search, e edit, b bash, o other. */
  ticks?: [number, ToolSort][]
  /** The last sign of life: a tool call or a model request, begun or ended. */
  activeAt?: number
  /** When the model request in flight began; 0 when none is. */
  askingAt?: number
  /** When the tool call in flight began; 0 when none is. */
  toolAt?: number
  /** The first line of an agent's final answer. */
  answer?: string
  /** Tokens the agent's run used, input and output. */
  tokens?: number
  model?: string
  /** The reasoning effort its requests ask for (`high`, `xhigh`, ...). */
  effort?: string
  /** Model requests seen, and what the latest one filled of the context window. */
  steps?: number
  ctxTokens?: number
  ctxMax?: number
  /** An estimate in USD from token counts and a price table: no bill. */
  costUsd?: number
  /** A server's last health check. */
  health?: { code: number | null; ms: number; at: number }
}

/** A wakeup the session has scheduled: /loop, ScheduleWakeup or CronCreate. */
export type Schedule = {
  id: string
  label: string
  /** Human cron text ("every 5 minutes"), when known. */
  when?: string
  recurring: boolean
  /** Epoch ms of the next fire, when known. */
  nextAt?: number
}

declare module 'claude-code' {
  interface PluginState {
    taskdeck: {
      tasks: Task[]
      autoOpened: boolean
      dismissed: string[]
      extra: Record<string, Extra>
      schedules: Schedule[]
      /** The Button armed for a second press (`stop-<id>`, `clear`), or none. */
      armed: string | null
      showAll: boolean
      /** Each agent's context percent, and what it was before the last change (for the SVG meter's grow). */
      meters: Record<string, { pct: number; from: number; at: number }>
    }
  }
}
