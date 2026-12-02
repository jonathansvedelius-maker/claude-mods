export type Ctx = { percent: number; tokens: number; window: number }
export type StepStatus = 'pending' | 'in_progress' | 'completed'
export type Step = { id: string; title: string; status: StepStatus }
/** What each bar showed before its last change, and when that change came. */
export type Anim = { ctxFrom: number; ctxAt: number; doneFrom: number; doneAt: number }

declare module 'claude-code' {
  interface PluginState {
    'session-line': { ctx: Ctx | null; steps: Step[]; anim: Anim }
  }
}
