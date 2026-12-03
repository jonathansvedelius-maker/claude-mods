/** `window` is the limit the bar measures against: the auto-compact window
 * when one is set below the model's (`isCompactWindow`), else the model's. */
export type Ctx = { percent: number; tokens: number; window: number; isCompactWindow?: boolean }
export type StepStatus = 'pending' | 'in_progress' | 'completed'
export type Step = { id: string; title: string; status: StepStatus }
/** What each bar showed before its last change, and when that change came. */
export type Anim = { ctxFrom: number; ctxAt: number; doneFrom: number; doneAt: number }

declare module 'claude-code' {
  interface PluginState {
    'session-line': { ctx: Ctx | null; steps: Step[]; anim: Anim }
  }
}
