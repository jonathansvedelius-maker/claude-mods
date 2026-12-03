import { atom, read, update } from 'claude-code'
import type { EngineInterface as Engine, PluginOptions, Register } from 'claude-code'

import type { Board, Cell } from '../types'
import { ARROW_H, ARROW_W, DOT, deploySvg, type Light, lightSvg, lightWidth, PLUG_H, PLUG_W, vpnSvg } from './lights'

// Everything environment-specific comes from the plugin's options (userConfig
// in plugin.json): which environments exist, where to probe them, which CD
// workflow deploys them, the GitHub repository, the login page and the timing.

export type Target = {
  name: string
  probe: string
  workflow?: string
  /** Reachable without the VPN: never blocked, says nothing about the VPN. */
  isPublic: boolean
  host: string
  /** The host's first DNS label ("app1" of app1.corp.example.com), when it has dots. */
  label?: string
  /** The probe URL's last path segment ("MyApp.Next"), if any. */
  segment?: string
}

/** Parses `<name> <probe URL> [<workflow>.yml] [public]` lines; a line without a name and URL is skipped. */
export function parseTargets(lines: readonly string[]): Target[] {
  const targets: Target[] = []
  for (const line of lines) {
    const words = line.trim().split(/\s+/)
    const name = words[0]
    const probe = words.find(w => /^https?:\/\//i.test(w))
    if (!name || !probe || name === probe) continue
    let url: URL
    try {
      url = new URL(probe)
    } catch {
      continue
    }
    const host = url.hostname.toLowerCase()
    const first = host.split('.')[0] ?? ''
    const segment = url.pathname.split('/').filter(Boolean).pop()
    targets.push({
      name,
      probe,
      workflow: words.find(w => /\.ya?ml$/i.test(w)),
      isPublic: words.some(w => w.toLowerCase() === 'public'),
      host,
      label: host.includes('.') && !/^\d+$/.test(first) ? first : undefined,
      segment,
    })
  }
  return targets
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
// A host stands alone (not the tail of a longer name); a first label may go on with ".domain".
const hostWord = (s: string) => new RegExp(`(?:^|[^\\w.-])${escape(s)}(?![\\w-]|\\.\\w)`, 'i')
const labelWord = (s: string) => new RegExp(`(?:^|[^\\w.-])${escape(s)}(?![\\w-])`, 'i')
const pathWord = (s: string) => new RegExp(`(?:^|[^\\w.-])${escape(s)}(?![\\w.-])`, 'i')

/** Which environments a URL or host string points at. Only an env's own host
 * or its last path segment counts; the bare words "Current" or "Previous" say
 * nothing about where a call goes. Where several envs share a host and none is
 * named by its path, the first one listed is assumed. */
export function envsInText(text: string, targets: readonly Target[]): string[] {
  const names = new Set<string>()
  for (const t of targets) if (t.segment && pathWord(t.segment).test(text)) names.add(t.name)
  const groups = new Map<string, Target[]>()
  for (const t of targets) groups.set(t.host, [...(groups.get(t.host) ?? []), t])
  for (const [host, group] of groups) {
    const [head] = group
    if (!head) continue
    const label = head.label
    const isLabelOwn = label !== undefined && targets.every(t => t.host === host || t.label !== label)
    const isHit = hostWord(host).test(text) || (isLabelOwn && labelWord(label).test(text))
    if (!isHit || group.some(t => names.has(t.name))) continue
    names.add(head.name)
  }
  return targets.filter(t => names.has(t.name)).map(t => t.name)
}

type Net = 'up' | 'down' | 'unknown'
type Login = 'ok' | 'out' | 'unknown'
type Deploy = { iso: string; at: string; state: 'ok' | 'failed' | 'running' }
type Env = { net: Net; login: Login; deploy?: Deploy; checkedAt: number; isOutByHttp?: boolean }

// The settings in force, read from the options each time the module registers.
let targets: Target[] = []
let githubRepo = ''
let playwrightEnv = ''
/** What a call to an unreachable env gets: stopped (`block`), or let through with a warning (`warn`). */
let onUnreachable: 'block' | 'warn' = 'block'
/** Where the band's row goes among other mods' rows: first (`top`), or where it loads. */
let bandPosition: 'top' | 'default' = 'top'
let loginRe: RegExp | undefined
let probeEveryMs = 60_000
let deployEveryMs = 10 * 60_000
let envs: Record<string, Env> = {}
const envOf = (name: string): Env => (envs[name] ??= { net: 'unknown', login: 'unknown', checkedAt: 0 })
let tzOffsetMin = 0

const STALE_MS = 30_000
const FLASH_MS = 1500

const text = (options: PluginOptions, key: string, fallback: string) =>
  typeof options[key] === 'string' ? (options[key] as string).trim() : fallback
const number = (options: PluginOptions, key: string, fallback: number, min: number) => {
  const value = Number(options[key])
  return Number.isFinite(value) && options[key] !== '' ? Math.max(min, value) : fallback
}
const list = (options: PluginOptions, key: string): string[] => {
  const value = options[key]
  if (Array.isArray(value)) return value as string[]
  return typeof value === 'string' && value.trim() ? value.split(/\n|,(?=\s*\S+\s+https?:)/) : []
}

function configure(options: PluginOptions) {
  targets = parseTargets(list(options, 'environments'))
  githubRepo = text(options, 'githubRepo', '')
  playwrightEnv = text(options, 'playwrightEnv', '')
  onUnreachable = text(options, 'onUnreachable', 'block') === 'warn' ? 'warn' : 'block'
  bandPosition = text(options, 'bandPosition', 'top') === 'default' ? 'default' : 'top'
  try {
    const pattern = text(options, 'loginPattern', '')
    loginRe = pattern ? new RegExp(pattern, 'i') : undefined
  } catch {
    loginRe = undefined
  }
  probeEveryMs = number(options, 'probeSeconds', 60, 15) * 1000
  deployEveryMs = number(options, 'deployMinutes', 10, 1) * 60_000
  envs = Object.fromEntries(targets.map(t => [t.name, { net: 'unknown', login: 'unknown', checkedAt: 0 } as Env]))
}

// What the band above the prompt draws; written by showStatus, read while drawing.
const board = atom({ plugin: 'env-preflight', key: 'board' } as const, { isVpnDown: false, vpnBadAt: 0, cells: [] })

// curl exit codes that mean "never reached the host": DNS, connect, timeout.
const UNREACHABLE = new Set([6, 7, 28])

/** One curl to the probe URL: its exit code, or undefined when curl itself could not run. */
const curl = ($: Engine, target: Target) =>
  $.process
    .run(['curl', '-sk', '-o', '/dev/null', '--max-time', '5', target.probe], { timeoutMs: 8000 })
    .then(ran => ran.exitCode)
    .catch(() => undefined)

/** Checks one environment. An env is only called down after two failed tries in
 * a row, so one slow answer does not block anything; a probe that could not run
 * at all leaves the env unknown, never down. */
async function probe($: Engine, target: Target) {
  let code = await curl($, target)
  if (code !== undefined && UNREACHABLE.has(code)) code = await curl($, target)
  const env = envOf(target.name)
  env.net = code === undefined ? 'unknown' : UNREACHABLE.has(code) ? 'down' : 'up'
  env.checkedAt = await $.clock.now()
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const two = (n: number) => String(n).padStart(2, '0')

// 24-hour local time with the day spelled out ("today 03:58", "yesterday 23:41",
// "5 Oct 11:58"), so a night deploy never reads as an afternoon one.
export function localStamp(iso: string, nowMs = Date.now()) {
  const shift = tzOffsetMin * 60_000
  const at = new Date(Date.parse(iso) + shift)
  const today = new Date(nowMs + shift)
  const time = `${two(at.getUTCHours())}:${two(at.getUTCMinutes())}`
  const dayOf = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
  const days = Math.round((dayOf(today) - dayOf(at)) / 86_400_000)

  if (days === 0) return `today ${time}`
  if (days === 1) return `yesterday ${time}`

  return `${at.getUTCDate()} ${MONTHS[at.getUTCMonth()]} ${time}`
}

const clockOf = (ms: number) => {
  const at = new Date(ms + tzOffsetMin * 60_000)
  return `${two(at.getUTCHours())}:${two(at.getUTCMinutes())}`
}

async function readDeploy($: Engine, target: Target) {
  if (!target.workflow || !githubRepo) return
  const ran = await $.process
    .run(
      ['gh', 'run', 'list', '--repo', githubRepo, '--workflow', target.workflow, '--limit', '1', '--json', 'status,conclusion,updatedAt'],
      { timeoutMs: 20_000 },
    )
    .catch(() => undefined)
  if (!ran || ran.exitCode !== 0) return
  let runs: { status: string; conclusion: string; updatedAt: string }[]
  try {
    runs = JSON.parse(ran.stdout || '[]')
  } catch {
    return
  }
  const [run] = runs
  const env = envOf(target.name)
  if (!run) return
  const before = env.deploy
  const state = run.status !== 'completed' ? 'running' : run.conclusion === 'success' ? 'ok' : 'failed'
  const now = await $.clock.now()
  env.deploy = { iso: run.updatedAt, at: localStamp(run.updatedAt, now), state }
  if (before?.state === 'running' && state !== 'running') {
    $.ui.toast(`${target.name}: deploy ${state === 'ok' ? 'finished' : 'failed'} ${env.deploy.at}`, { timeoutMs: 10_000 })
  }
}

// When each thing last turned bad (net, deploy, VPN), so its light can flash
// once right after and then hold steady.
const wasBad: Record<string, boolean> = {}
const badAt: Record<string, number> = {}

async function showStatus($: Engine, extra: Partial<Board> = {}) {
  const now = await $.clock.now()
  const track = (key: string, isBad: boolean) => {
    if (isBad && !wasBad[key]) badAt[key] = now
    wasBad[key] = isBad

    return badAt[key] ?? 0
  }
  const cell = (target: Target): Cell => {
    const { name } = target
    const env = envOf(name)
    const tone = env.net === 'down' ? 'down' : env.login === 'out' ? 'out' : env.net === 'up' ? 'ok' : 'unknown'
    const mark = env.net === 'down' ? '✗' : env.login === 'out' ? '⚠ logged out' : env.net === 'up' ? '✓' : '?'
    const deploy = env.deploy
      ? env.deploy.state === 'running'
        ? { text: '⟳ deploying', state: 'running' as const }
        : { text: `⬆ ${env.deploy.at}${env.deploy.state === 'failed' ? ' (failed)' : ''}`, state: env.deploy.state }
      : undefined
    const reach =
      env.net === 'down'
        ? target.isPublic
          ? 'unreachable'
          : 'unreachable (VPN?)'
        : env.login === 'out'
          ? 'reachable, logged out'
          : env.net === 'up'
            ? 'reachable'
            : 'not checked yet'
    const detail = [
      `${name}: ${reach}`,
      env.checkedAt ? `checked ${clockOf(env.checkedAt)}` : undefined,
      env.deploy
        ? env.deploy.state === 'running'
          ? 'deploy running'
          : `last deploy ${env.deploy.at}${env.deploy.state === 'failed' ? ', failed' : ''}`
        : undefined,
    ]
      .filter(Boolean)
      .join(' · ')

    return {
      name,
      mark,
      tone,
      deploy,
      netBadAt: track(`${name}:net`, env.net === 'down'),
      deployBadAt: track(`${name}:deploy`, env.deploy?.state === 'failed'),
      detail,
    }
  }
  // Only the internal envs say anything about the VPN; public ones need none.
  const internal = targets.filter(t => !t.isPublic)
  const isVpnDown = internal.length > 0 && internal.every(t => envOf(t.name).net === 'down')
  const before = await read($, board)
  const next: Board = {
    isVpnDown,
    vpnBadAt: track('vpn', isVpnDown),
    isChecking: before.isChecking,
    cells: targets.map(cell),
    ...extra,
  }
  await update($, board, () => next)
}

async function probeAll($: Engine) {
  await Promise.all(targets.map(t => probe($, t)))
  await showStatus($)
}

async function readAllDeploys($: Engine) {
  await Promise.all(targets.map(t => readDeploy($, t)))
  await showStatus($)
}

async function checkNow($: Engine) {
  if ((await read($, board)).isChecking) return
  await update($, board, b => ({ ...b, isChecking: true }))
  try {
    await probeAll($)
    await readAllDeploys($)
  } finally {
    await update($, board, b => ({ ...b, isChecking: false }))
  }
}

// Heredoc bodies are data fed to a command (a script, a file being written),
// not something that goes over the network from the Bash line itself.
function withoutHeredocs(command: string): string {
  return command.replace(/<<-?\s*(['"]?)(\w+)\1[^\n]*\n[\s\S]*?\n\s*\2(?=\s*(?:\n|$))/g, '<<$2')
}

// A command that can reach a host: one of these tools at command position
// (line start, or after ; & | ( `), past env assignments and sudo/env/time.
const NETWORK_TOOL = new RegExp(
  '(?:^|[;&|(`\\n])\\s*(?:(?:sudo|env|time|nohup|command|exec|xargs)\\s+(?:-\\S+\\s+)*|\\w+=\\S*\\s+)*' +
    '(?:' +
    [
      // HTTP clients and browsers
      'curl', 'wget', 'http', 'https', 'xh', 'curlie', 'hurl', 'grpcurl', 'aria2c', 'lynx', 'w3m', 'links', 'open',
      'Invoke-WebRequest', 'Invoke-RestMethod', 'iwr', 'irm',
      // raw sockets, remote shells and copies
      'nc', 'ncat', 'netcat', 'socat', 'telnet', 'ssh', 'mosh', 'scp', 'sftp', 'ftp', 'rsync', 'smbclient',
      // name and route lookups
      'ping', 'ping6', 'nslookup', 'dig', 'host', 'traceroute', 'tracepath', 'mtr', 'nmap',
      'openssl\\s+s_client', 'gh\\s+api', 'git\\s+(?:clone|fetch|pull|push|ls-remote)',
      // inline code on the command line (a heredoc body is stripped before this runs)
      '(?:python3?|node|deno|bun|ruby|perl|php)\\s+(?:-\\S+\\s+)*-[cepr]',
    ].join('|') +
    ')\\b',
)

const PLAYWRIGHT_RUN = /playwright test/

/** Whether a command's output carries an HTTP 401 status: a status line
 * (`HTTP/1.1 401`, `HTTP/2 401`) or a JSON `"status-code": 401`. The word
 * "Unauthorized" alone is not enough: a log line or a response body can say it. */
export const isHttp401 = (output: string): boolean =>
  /(?:^|\n)\s*(?:<\s*)?HTTP\/[\d.]+\s+401\b|"status-?code"\s*:\s*401\b/i.test(output)

/** Which environments a Bash command is about to reach. A Playwright run with
 * no env URL inline goes to `defaultEnv` (the `playwrightEnv` option). */
export function targetsOfCommand(command: string, among: readonly Target[] = targets, defaultEnv = playwrightEnv): string[] {
  const clean = withoutHeredocs(command)
  const isPlaywrightRun = PLAYWRIGHT_RUN.test(clean)
  const names = NETWORK_TOOL.test(clean) || isPlaywrightRun ? envsInText(clean, among) : []
  if (isPlaywrightRun && names.length === 0 && among.some(t => t.name === defaultEnv)) names.push(defaultEnv)

  return names
}

/** Which environments a browser navigation URL is about to reach. */
export function targetsOfUrl(url: string, among: readonly Target[] = targets): string[] {
  return envsInText(url, among)
}

/** Whether a drawn tree shows anything: an empty Box or nothing is no band. */
function hasContent(el: unknown): boolean {
  if (el === null || el === undefined || el === false || el === '') return false
  if (typeof el === 'string') return el.trim() !== ''
  if (Array.isArray(el)) return el.some(hasContent)
  if (typeof el !== 'object') return true
  const node = el as { type?: string; children?: unknown }
  if (node.type === 'Box') return hasContent(node.children)
  return true
}

const TONE: Record<Cell['tone'], string> = { ok: 'success', down: 'error', out: 'warning', unknown: 'subtle' }
const LIGHT: Record<Cell['tone'], Light> = { ok: 'ok', down: 'bad', out: 'warn', unknown: 'unknown' }
const SAYS: Record<Cell['tone'], string> = { ok: 'reachable', down: 'unreachable', out: 'logged out', unknown: 'not checked yet' }

export const register: Register = (on, options) => {
  configure(options)

  on('session.start', async ($, e, next) => {
    const names = targets.map(t => t.name).join(', ')
    await $.command
      .register({
        name: 'preflight',
        description: names ? `Check reachability, login and the last deploy for ${names} now` : 'Check your environments now',
      })
      .catch(() => undefined)
    // the status lives in the band above the prompt: clear any old status line
    $.ui.status(undefined)
    const offset = await $.process.run(['date', '+%z']).catch(() => undefined)
    const match = offset?.stdout.trim().match(/^([+-])(\d\d)(\d\d)$/)
    if (match) tzOffsetMin = (match[1] === '-' ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3]))
    if (targets.length > 0) {
      void probeAll($).then(() => readAllDeploys($))
      $.clock.every(probeEveryMs, () => void probeAll($))
      if (githubRepo) $.clock.every(deployEveryMs, () => void readAllDeploys($))
    }

    return next(e)
  })

  on('command.run', { command: 'preflight' }, async $ => {
    if (targets.length === 0) {
      return { text: 'env-preflight: no environments configured. Add them under the plugin\'s "environments" option.' }
    }
    await probeAll($)
    await readAllDeploys($)
    const lines = targets.map(({ name, isPublic }) => {
      const env = envOf(name)
      const net = env.net === 'up' ? 'reachable' : env.net === 'down' ? (isPublic ? 'UNREACHABLE' : 'UNREACHABLE (VPN?)') : 'unknown'
      const login = env.login === 'out' ? ', last seen logged out' : ''
      const deploy = env.deploy ? `, last deploy ${env.deploy.at} (${env.deploy.state})` : ''

      return `${name}: ${net}${login}${deploy}`
    })

    return { text: lines.join('\n') }
  })

  // Other mods draw rows in the same band; with bandPosition `top` this row
  // goes first, whatever order the mods loaded in.
  on('ui.render', { component: 'AbovePromptList' }, async ($, e, next) => {
    if (bandPosition !== 'top') return next(e)
    const isMine = (plugin: string) => plugin === 'env-preflight' || plugin.startsWith('env-preflight@')
    const rows = e.props.rows
    const mine = rows.filter(r => isMine(r.plugin))
    if (mine.length === 0 || rows.indexOf(mine[0]!) === 0) return next(e)
    return next({ ...e, props: { ...e.props, rows: [...mine, ...rows.filter(r => !isMine(r.plugin))] } })
  })

  // The band above the prompt: one row of environments, stacked over
  // whatever another mod draws there, so neither hides the other.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const below = await next(e)
    if (e.props.hasSurvey) return below
    const { isVpnDown, vpnBadAt, isChecking, cells } = await read($, board)
    if (!isVpnDown && cells.length === 0) return below
    const table = $.ui.resolve(e)
    const { Box, Button, Text } = table
    // The terminal has no Svg: it keeps the text marks. (The test harness hands
    // the terminal an `Svg` that draws nothing, hence the surface check.)
    const Svg = e.surface !== 'terminal' && 'Svg' in table ? table.Svg : undefined
    const now = await $.clock.now()
    const isFresh = (at: number) => at > 0 && now - at < FLASH_MS

    const picture = (source: string, alt: string, width: number, height: number) =>
      Svg ? <Svg source={source} alt={alt} width={width} height={height} isInteractive /> : null

    const recheck = Svg ? (
      <Button key="recheck" label={isChecking ? 'Checking…' : 'Check now'} plain dimColor={isChecking} onPress={() => void checkNow($)} />
    ) : null

    const row = isVpnDown ? (
      <Box flexDirection="row" alignItems="center" gap={1}>
        {picture(vpnSvg(isFresh(vpnBadAt), 'VPN off: no internal environment answers'), 'VPN off', PLUG_W, PLUG_H)}
        <Text color="error" bold>{Svg ? 'VPN off' : 'VPN ✗'}</Text>
        <Text dimColor>nothing internal is reachable</Text>
        {recheck}
      </Box>
    ) : (
      <Box flexDirection="row" flexWrap="wrap" alignItems="center" columnGap={3}>
        {cells.map(c => (
          <Box flexDirection="row" alignItems="center" gap={1}>
            <Text bold>{c.name}</Text>
            {Svg ? (
              <Box flexDirection="row" alignItems="center" gap={1}>
                {picture(lightSvg(LIGHT[c.tone], isFresh(c.netBadAt), false, c.detail), SAYS[c.tone], lightWidth(LIGHT[c.tone]), DOT)}
                {c.tone === 'out' ? <Text color="warning">logged out</Text> : null}
              </Box>
            ) : (
              <Text color={TONE[c.tone]}>{c.mark}</Text>
            )}
            {c.deploy && Svg ? (
              <Box flexDirection="row" alignItems="center" gap={1}>
                {picture(
                  deploySvg(c.deploy.state, isFresh(c.deployBadAt), c.detail),
                  c.deploy.state === 'running' ? 'deploying' : c.deploy.state === 'failed' ? 'last deploy failed' : 'last deploy',
                  ARROW_W,
                  ARROW_H,
                )}
                <Text dimColor={c.deploy.state === 'ok'} color={c.deploy.state === 'failed' ? 'error' : c.deploy.state === 'running' ? 'warning' : undefined}>
                  {c.deploy.text.replace(/^[⬆⟳] /, '')}
                </Text>
              </Box>
            ) : c.deploy ? (
              <Text dimColor={c.deploy.state === 'ok'} color={c.deploy.state === 'failed' ? 'error' : c.deploy.state === 'running' ? 'warning' : undefined}>
                {c.deploy.text}
              </Text>
            ) : null}
          </Box>
        ))}
        {recheck && cells.some(c => c.tone === 'down' || c.tone === 'out') ? recheck : null}
      </Box>
    )

    return hasContent(below) ? (
      <Box flexDirection="column">
        {row}
        {below}
      </Box>
    ) : row
  })

  on('tool.call', async ($, e, next) => {
    let touched: string[] = []
    if (e.tool === 'Bash') {
      touched = targetsOfCommand(e.command)
    } else if (e.tool === 'mcp__playwright__browser_navigate') {
      touched = targetsOfUrl(String((e as { url?: unknown }).url ?? ''))
    }

    if (touched.length > 0) {
      const now = await $.clock.now()
      await Promise.all(
        targets.filter(t => touched.includes(t.name) && now - envOf(t.name).checkedAt > STALE_MS).map(t => probe($, t)),
      )
      await showStatus($)
      // A public env needs no VPN, so an unreachable one never means "turn on the VPN".
      const down = targets.filter(t => touched.includes(t.name) && !t.isPublic && envOf(t.name).net === 'down').map(t => t.name)
      if (down.length > 0 && onUnreachable === 'warn') {
        $.ui.toast(`${down.join(', ')} unreachable — is the VPN on?`, { timeoutMs: 8000 })
      } else if (down.length > 0) {
        $.ui.toast(`${down.join(', ')} unreachable — connect the VPN`, { timeoutMs: 8000 })

        return {
          deny:
            `env-preflight: ${down.join(', ')} is unreachable from this machine (DNS/connect failed twice), so the VPN is most likely off. ` +
            'The call was stopped before it ran. Ask the user to connect the VPN, then retry; do not work around it.',
        }
      }
    }

    const ran = await next(e)
    if (ran.deny !== undefined) return ran

    // After: notice a login page or a rejected token, so the band says so.
    const output = ran.text ?? ''
    if (e.tool.startsWith('mcp__playwright__')) {
      const url = output.match(/Page URL: (\S+)/)?.[1]
      const name = url ? envsInText(url, targets)[0] : undefined
      if (url && name) {
        const isLogin = loginRe?.test(url) ?? false
        if (isLogin && envOf(name).login !== 'out') {
          $.ui.toast(`${name}: logged out — sign in, then say "go"`, { timeoutMs: 8000 })
        }
        envOf(name).login = isLogin ? 'out' : 'ok'
        envOf(name).isOutByHttp = false
        await showStatus($)
      }
    } else if (e.tool === 'Bash' && PLAYWRIGHT_RUN.test(e.command) && ran.isError) {
      if ((loginRe?.test(output) ?? false) || /redirected to login/i.test(output)) {
        for (const name of touched) envOf(name).login = 'out'
        $.ui.toast(`${touched.join(', ')}: the session expired during the run`, { timeoutMs: 8000 })
        await showStatus($)
      }
    } else if (e.tool === 'Bash' && touched.length > 0) {
      const isRejected = isHttp401(output)
      let isChanged = false
      for (const name of touched) {
        const env = envOf(name)
        if (isRejected && env.login !== 'out') {
          env.login = 'out'
          env.isOutByHttp = true
          isChanged = true
        } else if (!isRejected && env.isOutByHttp) {
          env.login = 'ok'
          env.isOutByHttp = false
          isChanged = true
        }
      }
      if (isRejected) $.ui.toast(`${touched.join(', ')} answered 401 — check the login or API token`, { timeoutMs: 8000 })
      if (isChanged) await showStatus($)
    }

    return ran
  })
}
