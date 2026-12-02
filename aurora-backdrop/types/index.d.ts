// The values aurora-backdrop keeps in $.state: the chosen scene and the
// terminal band's animation tick.
export type SceneName = string

declare module 'claude-code' {
  interface PluginState {
    'aurora-backdrop': { scene: SceneName; frame: number }
  }
}
