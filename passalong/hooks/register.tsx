import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Run } from '../types'
import { badge, drawFlower, headline, isLive, pace } from './draw'
import { clean, inspect, seal, sourcesIn } from './guard'
import { asksIn, baseName, draftText, filesIn, handoffPrompt, newChatUrl, redact, slashes, slug, stampOf, titleOf, transcriptTail, unfence, type Facts } from './note'

// Passalong (a passalong plant is one gardeners hand on to each other): writes a
// handoff of the chat and starts the next chat with it, in the same project.
// Offers itself at OFFER_AT tokens; /passalong at any time.

const OFFER_AT = 250_000
const SNOOZE = 75_000
const USUAL_SECONDS = 40
const PANE = 'passalong'
const TOOL = 'mcp__passalong__hand_over'

const runAtom = atom({ plugin: 'passalong', key: 'run' } as const, null)
const textAtom = atom({ plugin: 'passalong', key: 'text' } as const, '')
/** Seconds the model has been writing. Apart from the run, so a tick leaves the drawing as it is. */
const secondsAtom = atom({ plugin: 'passalong', key: 'seconds' } as const, 0)

type $ = EngineInterface

/** How the app's own text shows each tone. Only what asks for a look has a color. */
const TONE = {
  ok: { dimColor: true },
  muted: { dimColor: true },
  accent: { dimColor: true },
  warn: { color: 'warning' },
  fail: { color: 'error' },
} as const

// These start over on a reload.
let offerFrom = OFFER_AT
let isTurnRunning = false
let isWriting = false
let isStarting = false

const patch = ($: $, change: Partial<Run>) => update($, runAtom, r => (r ? { ...r, ...change } : r))

async function open($: $, phase: Run['phase'], tokens?: number) {
  const run: Run = {
    phase,
    tokens: tokens ?? (await $.session.usage()).context.tokens ?? 0,
    // The project root, not the cwd: a `cd` in the shell moves only the cwd.
    project: baseName(await $.session.root()),
    title: '',
    words: 0,
    path: '',
    isDraft: false,
    note: '',
  }
  await update($, runAtom, () => run)
}

/** Writes now, or when the running turn ends: a fork in the middle of one misses its outcome. */
async function request($: $) {
  if (isWriting || isStarting) return
  // A prompt another mod swallowed starts no turn, so the session is asked too.
  if (isTurnRunning && (await $.session.info()).state?.status !== 'idle') return open($, 'queued')
  void write($)
}

async function dismiss($: $) {
  const r = await read($, runAtom)
  if (r?.phase === 'offer') offerFrom = r.tokens + SNOOZE
  else offerFrom = Math.max(offerFrom, (r?.tokens ?? 0) + SNOOZE)
  await update($, runAtom, () => null)
}

// ---------------------------------------------------------------- writing

async function facts($: $, root: string, messages: Parameters<typeof filesIn>[0]): Promise<Facts> {
  const git = (...args: string[]) =>
    $.process
      .run(['git', ...args], { cwd: root, timeoutMs: 10_000 })
      .then(r => (r.exitCode === 0 ? r.stdout : ''))
      .catch(() => '')
  const [branch, status] = await Promise.all([git('branch', '--show-current'), git('status', '--porcelain')])
  return {
    root: slashes(root),
    branch: branch.trim(),
    changed: status.split(/\r?\n/).filter(l => l.trim() !== '').slice(0, 30),
    files: filesIn(messages),
    asks: asksIn(messages),
  }
}

/** The session's own model over the whole chat; else a fresh one over its tail; else none. */
async function compose($: $, f: Facts, messages: Parameters<typeof filesIn>[0]): Promise<string | undefined> {
  const prompt = handoffPrompt(f)
  const forked = await $.model.fork({ prompt }).catch(() => undefined)
  if (forked?.isAnswered) return forked.text
  const r = await $.model
    .complete({ model: 'sonnet', prompt: `The conversation so far (newest last):\n\n${transcriptTail(messages)}\n\n---\n\n${prompt}`, maxTokens: 6000, timeoutMs: 180_000 })
    .catch(() => undefined)
  return r?.isAnswered ? r.text : undefined
}

async function homeDir($: $) {
  const home = (await $.env.get('USERPROFILE')) || (await $.env.get('HOME'))
  return (await $.env.get('CLAUDE_CONFIG_DIR')) || `${home ?? ''}/.claude`
}

async function write($: $) {
  if (isWriting) return
  isWriting = true
  try {
    await open($, 'reading')
    const root = await $.session.root()
    const messages = await $.session.messages()
    const f = await facts($, root, messages)
    const began = await $.clock.now()
    const since = async () => Math.round(((await $.clock.now()) - began) / 1000)
    const usual = await $.store.get('seconds')
    await update($, secondsAtom, () => 0)
    await patch($, { phase: 'writing', estimate: typeof usual === 'number' ? usual : USUAL_SECONDS })
    const ticker = $.clock.every(1000, () => {
      void since().then(s => update($, secondsAtom, () => s)).catch(() => undefined)
    })
    let reply: string | undefined
    try {
      reply = await compose($, f, messages)
    } finally {
      ticker.cancel()
    }
    if (reply) await $.store.set('seconds', Math.max(10, Math.round((typeof usual === 'number' ? usual + (await since()) : 2 * (await since())) / 2)))
    await patch($, { phase: 'saving' })
    const raw = redact(reply ? unfence(reply) : draftText(f))
    const flags = inspect(raw)
    const sources = sourcesIn(messages)
    const body = clean(raw)
    const title = titleOf(body)
    // What is shown, saved, copied and sent is this one text.
    const text = seal(body, sources, flags)
    const path = `${slashes(await homeDir($))}/handoffs/${stampOf(await $.clock.now())}-${slug(title)}.md`
    await $.fs.write(path, `${text}\n`)
    await update($, textAtom, () => text)
    await patch($, {
      phase: 'ready',
      title,
      path,
      words: body.split(/\s+/).length,
      isDraft: reply === undefined,
      flags,
      sources,
      isReviewed: false,
      note: flags.length ? `Open Read and confirm at the end before you start. The check found: ${flags.join(', ')}.` : '',
    })
  } catch (err) {
    await patch($, { phase: 'failed', note: String(err instanceof Error ? err.message : err).slice(0, 160) })
  } finally {
    isWriting = false
  }
}

// ---------------------------------------------------------------- handing over

async function copy($: $, surface: string | undefined) {
  const text = await read($, textAtom)
  const r = await $.ui.copy({ text, ...(surface ? { surface } : {}) } as Parameters<$['ui']['copy']>[0]).catch(() => undefined)
  // A toast, so that a warning in the note stays up.
  if (r?.isCopied) return $.ui.toast('Copied.')
  // The desktop app may hold no clipboard for a mod: Windows' own, UTF-8 in.
  const ran = await $.process
    .run(['powershell.exe', '-NoProfile', '-NonInteractive', '-Command', '[Console]::InputEncoding=[Text.UTF8Encoding]::new($false); Set-Clipboard -Value ([Console]::In.ReadToEnd())'], { stdin: text, timeoutMs: 15_000 })
    .catch(() => undefined)
  $.ui.toast(ran?.exitCode === 0 ? 'Copied.' : 'Could not copy. Press Read and select the text.')
}

/**
 * The next chat, in this chat's project. The app starts it itself where it
 * lets a mod ask; else its link opens a filled-in chat with the folder named.
 */
async function startNext($: $, isPlan = false) {
  const r = await read($, runAtom)
  if (!r || r.phase !== 'ready' || isStarting) return
  if (r.flags?.length && !r.isReviewed) return
  isStarting = true
  try {
    const root = await $.session.root()
    const text = await read($, textAtom)
    await patch($, { phase: 'starting', note: '' })
    const before = new Set((await listChats($))?.map(x => x.sessionId))
    const started = await $.mcp
      .call('ccd_session', 'start_session', {
        initiation: 'user_asked',
        context: 'fresh',
        // The same work goes on, so it goes on in the same checkout.
        use_worktree: false,
        title: r.title,
        prompt: text,
        // The app itself then keeps the new chat from changing anything unasked.
        ...(isPlan ? { permission_mode: 'plan' } : {}),
        background: `Continues an earlier chat in the project \`${slashes(root)}\`. The whole handoff is in the task and saved in \`${r.path}\`. This chat replaces the old one: first call mcp__ccd_session_mgmt__detach_session with session_id "self" if you have that tool, and carry on if it is refused.`,
      })
      .catch(() => undefined)
    if (started && !started.isError) {
      const found = await findStarted($, r.title, before, JSON.stringify(started.content))
      if (found.isMissing) {
        // Neither the answer nor the app's list shows it: a link too could make two chats.
        const why = started.content.map(c => ('text' in c ? String(c.text) : '')).join(' ').replace(/\s+/g, ' ').slice(0, 160)
        return await patch($, { phase: 'ready', note: `The app shows no new chat. It answered: ${why || '(nothing)'}` })
      }
      const isShown = found.id !== undefined && (await callApp($, 'ccd_window', 'open_session_in', { session_id: found.id, target: 'focus' }))
      // Set free, or the app wakes this full chat each time the new one ends a turn.
      if (found.id) await callApp($, 'ccd_session_mgmt', 'detach_session', { session_id: found.id })
      $.ui.toast(`New chat running in ${r.project}`)
      return await patch($, {
        phase: 'started',
        note: isShown ? '' : `Open “${r.title}” in the sidebar. It is already working.`,
      })
    }
    if (isPlan) {
      // A link cannot ask for plan mode, so it is no stand-in here.
      return await patch($, { phase: 'ready', note: 'The app could not start it in plan mode. Use Copy and paste it into a chat in plan mode.' })
    }
    await openLink($, newChatUrl(root, r.path))
    await patch($, { phase: 'ready', note: `New chat opened. Check that the folder is ${r.project}, then send.` })
  } catch {
    await patch($, { phase: 'ready', note: 'Could not open the new chat. Use Copy.' })
  } finally {
    isStarting = false
  }
}

/** Calls one of the app's own tools; whether it took. */
const callApp = ($: $, server: string, tool: string, args: Record<string, unknown>) =>
  $.mcp.call(server, tool, args).then(a => !a.isError, () => false)

type Chat = { sessionId?: string; title?: string }

/** The chats the app ties to this one; undefined when it does not say. */
async function listChats($: $): Promise<Chat[] | undefined> {
  try {
    const listed = await $.mcp.call('ccd_session_mgmt', 'list_sessions', { linked: true })
    if (listed.isError) return undefined
    const rows: unknown = JSON.parse(listed.content.map(c => ('text' in c ? String(c.text) : '')).join(''))
    return Array.isArray(rows) ? (rows as Chat[]) : undefined
  } catch {
    return undefined
  }
}

/**
 * The chat that was just started. Its id is taken from the app's list alone: a
 * row with this title that was not there before. The answer is loose text that
 * may repeat the title, so an id in it shows that a chat started, not which.
 */
async function findStarted($: $, title: string, before: ReadonlySet<string | undefined>, answer: string): Promise<{ id?: string; isMissing: boolean }> {
  const rows = await listChats($)
  const fresh = rows?.filter(x => x.title === title && !before.has(x.sessionId)) ?? []
  const id = fresh.length === 1 ? fresh[0]!.sessionId : undefined
  if (id && /^local_[\w-]+$/.test(id)) return { id, isMissing: false }
  return { isMissing: rows !== undefined && fresh.length === 0 && !/local_[\w-]+/.test(answer) }
}

async function openLink($: $, url: string) {
  const { platform } = await $.session.info()
  const argv =
    platform === 'macos' ? ['open', url] : platform === 'linux' ? ['xdg-open', url] : ['rundll32.exe', 'url.dll,FileProtocolHandler', url]
  const ran = await $.process.run(argv, { timeoutMs: 15_000 })
  if (ran.exitCode !== 0) throw new Error('link')
}

// ---------------------------------------------------------------- hooks

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'passalong', description: 'Write a handoff of this chat and start a new chat with it' })
    await $.tool.register({
      name: 'hand_over',
      description:
        'Write a handoff of this whole chat and offer to start a new chat with it, in the same project. Use when the user asks to hand off, refresh or continue in a new chat, in any language. It starts when your turn ends.',
      inputSchema: { type: 'object', properties: {} },
    })
    // A reload cuts off work under way; what is left of it is a dead band.
    const r = await read($, runAtom)
    if (r && (isLive(r.phase) || r.phase === 'queued')) {
      await update($, runAtom, () => (r.phase === 'starting' ? { ...r, phase: 'ready' as const } : null))
    }
    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    const tokens = e.context.tokens ?? 0
    if (tokens < OFFER_AT) offerFrom = OFFER_AT
    const r = await read($, runAtom)
    if (!r && tokens >= offerFrom) await open($, 'offer', tokens)
    // Compacted since: the offer is moot.
    else if (r?.phase === 'offer' && tokens > 0 && tokens < OFFER_AT) await update($, runAtom, () => null)
    return next(e)
  }).catch(($, e, next) => next(e))

  on('prompt.submit', ($, e, next) => {
    isTurnRunning = true
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    if (e.agentId === undefined) {
      isTurnRunning = false
      if ((await read($, runAtom))?.phase === 'queued') void write($)
    }
    return done
  })

  on('command.run', { command: 'passalong' }, async $ => {
    isTurnRunning = false
    await request($)
    return { text: 'Writing the handoff, usually in under a minute. Follow it above the prompt.' }
  })

  on('tool.call', async ($, e, next) => {
    if ((e.tool as string) !== TOOL) return next(e)
    isTurnRunning = true
    await request($)
    return { result: 'The handoff is written when this turn ends and shows above the prompt. Say so in one short line and end your turn.' } as never
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const below = await next(e)
    const r = await read($, runAtom)
    if (!r || e.props.hasSurvey) return below
    const { Box, Button, Text } = $.ui.resolve(e)

    const close = (label: string) => <Button key="close" label={label} dimColor onPress={() => dismiss($)} />
    const buttons =
      r.phase === 'offer' ? (
        <Box key="b" flexDirection="row" gap={1} flexWrap="wrap">
          <Button key="write" variant="primary" label="Hand over" onPress={() => request($)} />
          <Button key="compact" label="Compact here" onPress={() => compact($)} />
          {close('Not now')}
        </Box>
      ) : r.phase === 'ready' && r.flags?.length ? (
        <Box key="b" flexDirection="row" gap={1} flexWrap="wrap">
          <Button key="review" {...(r.isReviewed ? {} : { variant: 'primary' as const })} label="Read" onPress={() => $.ui.open({ id: PANE, title: 'Handoff' })} />
          {r.isReviewed && <Button key="plan" variant="primary" label="Start in plan mode" onPress={() => void startNext($, true)} />}
          {r.isReviewed && <Button key="start" label="Start as usual" onPress={() => void startNext($)} />}
          <Button key="copy" label="Copy" onPress={p => copy($, p.surface)} />
          {close('Close')}
        </Box>
      ) : r.phase === 'ready' ? (
        <Box key="b" flexDirection="row" gap={1} flexWrap="wrap">
          <Button key="start" variant="primary" label={`Start in ${r.project}`} onPress={() => void startNext($)} />
          <Button key="read" label="Read" onPress={() => $.ui.open({ id: PANE, title: 'Handoff' })} />
          <Button key="copy" label="Copy" onPress={p => copy($, p.surface)} />
          {close('Close')}
        </Box>
      ) : r.phase === 'failed' ? (
        <Box key="b" flexDirection="row" gap={1} flexWrap="wrap">
          <Button key="write" variant="primary" label="Try again" onPress={() => request($)} />
          {close('Close')}
        </Box>
      ) : r.phase === 'queued' || r.phase === 'started' ? (
        <Box key="b" flexDirection="row">{close(r.phase === 'queued' ? 'Cancel' : 'Close')}</Box>
      ) : null

    const [label, tone] = badge(r)
    const isWritingNow = r.phase === 'writing'
    const seconds = isWritingNow ? await read($, secondsAtom) : 0
    const detail = isWritingNow ? pace(seconds, r.estimate ?? USUAL_SECONDS) : label
    const note = r.note !== '' && <Text dimColor>{r.note}</Text>

    if (e.surface === 'terminal') {
      return (
        <Box flexDirection="column" alignItems="flex-start">
          {below}
          <Text bold>
            {headline(r)} · {label} → {r.project}
          </Text>
          <Box flexDirection="row" gap={1} flexWrap="wrap" alignItems="center">
            {isWritingNow && <Text>{detail}</Text>}
            {buttons}
            {note}
          </Box>
        </Box>
      )
    }

    const table = $.ui.resolve(e)
    const pic = drawFlower(r.phase)

    // What it says to the left, buttons to the right, on one row while they fit.
    return (
      <Box flexDirection="column" gap={1} alignItems="stretch">
        {below}
        <Box flexDirection="row" flexWrap="wrap" alignItems="center" justifyContent="space-between" columnGap={2} rowGap="xs" width="100%">
          <Box flexDirection="row" alignItems="center" gap={1} flexShrink={1} minWidth={0}>
            {'Svg' in table && <table.Svg source={pic.source} alt={`${headline(r)}. ${label}.`} width={pic.width} height={pic.height} isInteractive />}
            <Text weight="semibold" wrap="truncate-end">
              {headline(r)}
            </Text>
            <Text {...TONE[tone]} tabular>
              {detail}
            </Text>
          </Box>
          {buttons}
        </Box>
        {note}
      </Box>
    )
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Button, Markdown, Text } = $.ui.resolve(e)
    const text = await read($, textAtom)
    const r = await read($, runAtom)
    if (!text) return <Text dimColor>No handoff yet. Type /passalong.</Text>
    return (
      <Box flexDirection="column" gap={1}>
        {r?.flags?.length ? <Text bold>The check found: {r.flags.join(', ')}</Text> : null}
        {r?.sources?.length ? <Text dimColor>This chat read outside content: {r.sources.join(', ')}. Look for anything you did not ask for.</Text> : null}
        <Markdown text={text} />
        {r?.phase === 'ready' && r.flags?.length && !r.isReviewed ? (
          <Button key="confirm" label="I have read it, let me start" onPress={() => patch($, { isReviewed: true, note: 'Start in plan mode to be safe: nothing changes until you approve.' })} />
        ) : null}
        {r?.path ? <Text dimColor>{r.path}</Text> : null}
      </Box>
    )
  })
}

/**
 * As if the user typed /compact: it waits for a running turn to end. Not
 * `$.session.compact`, which the desktop app's sessions refuse.
 */
async function compact($: $) {
  const r = await read($, runAtom)
  const isBusy = (await $.session.info()).state?.status === 'busy'
  await dismiss($)
  if (isBusy) $.ui.toast('Compacts when Claude is done.')
  void $.command.run({ command: 'compact' }).catch(async (e: unknown) => {
    $.ui.toast(`Could not compact: ${e instanceof Error ? e.message : String(e)}`)
    await update($, runAtom, now => now ?? r)
  })
}
