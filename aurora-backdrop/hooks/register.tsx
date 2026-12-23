import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ThemeResult, ThemeSetArgs } from 'claude-code'

import { DEFAULT_SCENE, SCENES, findScene } from './scenes'
import { bandFrame } from './terminal-band'

const PLUGIN = 'aurora-backdrop'
const COMMAND = 'backdrop'
const STORE_KEY = 'scene'
const OFF = 'off'
const NAMES = [...SCENES.map(one => one.name), OFF]

// The terminal's stand-in for the backdrop: a row above the prompt, redrawn
// on every tick. `scene` mirrors the stored choice so drawing never waits on the store.
const sceneAtom = atom({ plugin: 'aurora-backdrop', key: 'scene' } as const, DEFAULT_SCENE)
const frameAtom = atom({ plugin: 'aurora-backdrop', key: 'frame' } as const, 0)
const FRAME_MS = 200

// What `/backdrop <args>` asks for: a scene by name, off, or (empty) a listing.
export type Choice = { kind: 'list' } | { kind: 'set'; name: string } | { kind: 'unknown'; name: string }

export function parseChoice(args: string): Choice {
  const name = args.trim().toLowerCase()

  if (name === '') {
    return { kind: 'list' }
  }

  return NAMES.includes(name) ? { kind: 'set', name } : { kind: 'unknown', name }
}

function listing(current: string): string {
  const rows = NAMES.map(name => `${name === current ? '●' : '○'} ${name}`)

  return `Backdrop: ${current}\n${rows.join('\n')}\nSwitch with /backdrop <name>.`
}

async function savedScene($: EngineInterface): Promise<string> {
  const saved = await $.store.get(STORE_KEY)

  return typeof saved === 'string' && NAMES.includes(saved) ? saved : DEFAULT_SCENE
}

// Every scene is drawn with no glass. The desktop app turns links white over
// glass, so this keeps the theme's link color; in return each scene paints its
// ground in the prompt panel's own color and keeps its middle column quiet.

// Host builds differ on the key that names a backdrop: the desktop app takes
// `id`, while this CLI build's types still say `scene`. The mod tries `id`
// first, falls back to `scene`, and remembers which one the host took.
export type BackdropKey = 'id' | 'scene'
const BACKDROP_KEYS: readonly BackdropKey[] = ['id', 'scene']
let acceptedKey: BackdropKey | undefined

// The look for a scene name: its palette and backdrop, or 'off' for the app's own.
export function lookFor(name: string, key: BackdropKey = 'id'): ThemeSetArgs | 'off' {
  const scene = findScene(name)

  if (scene === undefined) {
    return 'off'
  }
  const backdrop = { [key]: scene.name, glass: false }

  // Cast, since each build's types know only one of the two keys.
  return { colors: scene.colors, backdrop } as unknown as ThemeSetArgs
}

// The scene a Backdrop render names, under either key.
export function backdropName(props: object): string | undefined {
  const named = props as { id?: unknown; scene?: unknown }
  const value = named.id ?? named.scene

  return typeof value === 'string' ? value : undefined
}

// Sets the look under the key the host took last, else each key in turn.
// Throws with every refusal when no key is taken.
async function setLook($: EngineInterface, name: string): Promise<ThemeResult> {
  const keys = acceptedKey === undefined ? BACKDROP_KEYS : [acceptedKey, ...BACKDROP_KEYS.filter(key => key !== acceptedKey)]
  const refusals: string[] = []

  for (const key of keys) {
    const look = lookFor(name, key)

    if (look === 'off') {
      return $.theme.clear()
    }
    try {
      const set = await $.theme.set(look)
      acceptedKey = key

      return set
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)

      if (!refusals.includes(message)) {
        refusals.push(message)
      }
    }
  }
  throw new Error(refusals.join(' / '))
}

// Draws the chosen look. A refusal is shown, never thrown, so the command still answers.
async function apply($: EngineInterface, name: string): Promise<void> {
  await update($, sceneAtom, () => name)
  const unpainted = findScene(name)?.problems.find(line => line.startsWith("Desktop won't paint"))

  if (unpainted !== undefined) {
    $.ui.toast(unpainted)
  }
  const isOff = findScene(name) === undefined

  try {
    const set = await setLook($, name)

    // An undrawn look with a request id only waits for an app to attach, which is
    // normal at start and in a terminal, so it is not worth a status row.
    const isWaiting = !set.isDrawn && set.requestId !== undefined

    $.ui.status(set.isDrawn || isOff || isWaiting ? undefined : set.reason)
  } catch (error) {
    $.ui.toast(`Backdrop could not be drawn: ${error instanceof Error ? error.message : String(error)}`)
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    // A new session may run on another host build, so it asks afresh.
    acceptedKey = undefined
    await $.command.register({
      name: COMMAND,
      description: 'Switch the scene behind the conversation',
      argumentHint: NAMES.join(' | '),
    })
    await apply($, await savedScene($))

    // Only a terminal session needs the ticking; desktop and mobile draw the SVG,
    // which animates by itself.
    if (e.surface === 'terminal') {
      $.clock.every(FRAME_MS, () => {
        update($, frameAtom, n => n + 1).catch(() => undefined)
      })
    }

    return next(e)
  })

  // A look set before the app attached stands, and the app asks for its
  // backdrop, yet shows nothing; one set while it is attached draws. So the
  // look is set again for each app that joins. Off is left alone: a clear here
  // would wipe another mod's theme.
  on('session.attach', async ($, e, next) => {
    const joined = await next(e)

    if (e.surface === 'desktop' || e.surface === 'mobile') {
      const name = await savedScene($)

      if (findScene(name) !== undefined) {
        await apply($, name)
      }
    }

    return joined
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.surface !== 'terminal' || e.props.hasSurvey || e.props.isCollapsed) {
      return next(e)
    }
    const name = await read($, sceneAtom)
    const label = ` ${name}`
    const runs = bandFrame(name, Math.max(0, e.props.bodyColumns - label.length), await read($, frameAtom))

    if (runs.length === 0) {
      return next(e)
    }
    const { Box, Text } = $.ui.resolve(e)

    return (
      <Box flexDirection="row">
        <Text wrap="truncate-end">
          {runs.map(run => (run.color === '' ? run.text : <Text color={run.color}>{run.text}</Text>))}
        </Text>
        <Text dimColor>{label}</Text>
      </Box>
    )
  })

  on('command.run', { command: COMMAND }, async ($, e) => {
    const choice = parseChoice(e.args)
    const current = await savedScene($)

    if (choice.kind === 'list') {
      return { text: listing(current) }
    }
    if (choice.kind === 'unknown') {
      return { text: `No scene called "${choice.name}". Pick one of: ${NAMES.join(', ')}.` }
    }
    await $.store.set(STORE_KEY, choice.name)
    await apply($, choice.name)

    return { text: choice.name === OFF ? 'Backdrop off.' : `Backdrop: ${choice.name}.` }
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    // Draw only our own backdrop, never another mod's scene of the same name.
    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || e.props.plugin !== PLUGIN) {
      return next(e)
    }
    const scene = findScene(backdropName(e.props) ?? '')

    if (scene === undefined) {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)

    return <Svg source={scene.svg} alt={scene.alt} isInteractive />
  })
}
