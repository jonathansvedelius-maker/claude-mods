export type Cell = {
  /** The environment's name, as the `environments` option lists it. */
  name: string
  mark: string
  tone: 'ok' | 'down' | 'out' | 'unknown'
  deploy?: { text: string; state: 'ok' | 'failed' | 'running' }
  /** When the env's reachability / its last deploy turned bad (0 = never): its light flashes briefly after. */
  netBadAt: number
  deployBadAt: number
  /** One line for the light's tooltip: reachability, when it was checked, the last deploy. */
  detail?: string
}

export type Board = {
  isVpnDown: boolean
  vpnBadAt: number
  /** A check the user started from the band is running. */
  isChecking?: boolean
  cells: Cell[]
}

declare module 'claude-code' {
  interface PluginState {
    'env-preflight': { board: Board }
  }
}
