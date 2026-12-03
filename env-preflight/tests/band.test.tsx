import { expect, mock, test } from 'claude-code/testing'

import { deploySvg, lightSvg, vpnSvg } from '../hooks/lights'
import { isHttp401, parseTargets, targetsOfCommand as ofCommand, targetsOfUrl as ofUrl } from '../hooks/register'

// Example environments: the manifest ships none, so each test that runs the
// mod hands these in as its settings.
const ENVS = [
  'Next https://app1.corp.example.com/MyApp.Next/ deploy-next.yml',
  'Current http://app2/MyApp.Current/ deploy-current.yml',
  'Previous http://app2/MyApp.Previous/ deploy-previous.yml',
  'Tracker https://tracker.example.org/ public',
]
const OPTS = { environments: ENVS, githubRepo: 'example-org/example-app', playwrightEnv: 'Next' }
const T = parseTargets(ENVS)
const targetsOfCommand = (command: string) => ofCommand(command, T, 'Next')
const targetsOfUrl = (url: string) => ofUrl(url, T)

const BAND = {
  component: 'AbovePrompt',
  props: { hasSurvey: false, isWorking: false, maxRows: 4, bodyColumns: 100, scroll: { top: 0 }, view: {} },
}

test('the status is drawn above the prompt, stacked over another mod\'s band', { options: OPTS }, async ($, on) => {
  mock.clock(on, { now: Date.now() })
  on('process.run', ($, e) => ({
    value:
      e.argv[0] === 'gh'
        ? { exitCode: 0, stdout: JSON.stringify([{ status: 'completed', conclusion: 'success', updatedAt: new Date().toISOString() }]), stderr: '' }
        : { exitCode: 0, stdout: '', stderr: '' },
  }) as never)
  on('ui.render', { component: 'AbovePrompt' }, ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    return <Box><Text>other-mod-row</Text></Box>
  })
  await $.command.run({ command: 'preflight', args: '' } as never)
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ plugin: 'env-preflight', surface, ...BAND } as never)
    expect(await ui.find({ type: 'Text', text: 'Next' })).toBeDefined()
    const stamp = surface === 'terminal' ? /^⬆ today \d\d:\d\d$/ : /^today \d\d:\d\d$/
    expect(await ui.find({ type: 'Text', text: stamp })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /other-mod-row/ })).toBeDefined()
    await ui.unmount()
  }
})

test('desktop draws SVG lights, the terminal keeps the text marks', { options: OPTS }, async ($, on) => {
  mock.clock(on, { now: 1_000_000 })
  on('process.run', ($, e) => ({
    value:
      e.argv[0] === 'gh'
        ? { exitCode: 0, stdout: JSON.stringify([{ status: 'in_progress', conclusion: '', updatedAt: new Date().toISOString() }]), stderr: '' }
        : { exitCode: 0, stdout: '', stderr: '' },
  }) as never)
  await $.command.run({ command: 'preflight', args: '' } as never)

  const desk = await $.ui.mount({ plugin: 'env-preflight', surface: 'desktop', ...BAND } as never)
  expect((await desk.findAll({ type: 'Svg' })).length).toBeGreaterThan(0)
  expect(await desk.find({ type: 'Text', text: 'Next' })).toBeDefined()
  expect(await desk.find({ type: 'Text', text: /deploying/ })).toBeDefined()
  expect(await desk.find({ type: 'Text', text: '✓' })).toBeUndefined()
  await desk.unmount()

  const term = await $.ui.mount({ plugin: 'env-preflight', surface: 'terminal', ...BAND } as never)
  expect((await term.findAll({ type: 'Svg' })).length).toBe(0)
  expect(await term.find({ type: 'Text', text: '✓' })).toBeDefined()
  await term.unmount()
})

test('a light flashes only right after it turned bad, and moves only when it asks for attention', async () => {
  expect(lightSvg('bad', true)).toContain('values="1;0.1;1"')
  expect(lightSvg('bad', false)).not.toContain('<animate')
  expect(lightSvg('ok')).not.toContain('<animate')
  expect(lightSvg('running', false, true)).toContain('dur="2.8s"')
  expect(lightSvg('unknown')).toContain('type="rotate"')
  expect(lightSvg('warn')).toContain('repeatCount="indefinite"')
  expect(deploySvg('running')).toContain('animateTransform')
  expect(deploySvg('ok')).not.toContain('<animate')
  expect(deploySvg('failed', true)).toContain('<animate')
  expect(vpnSvg(true)).toContain('fill="freeze"')
  expect(vpnSvg(false)).not.toContain('fill="freeze"')
})

test('a tooltip title is escaped into the SVG', () => {
  const svg = lightSvg('ok', false, false, 'Next: reachable · <checked> "now" & then')
  expect(svg).toContain('<title>Next: reachable · &lt;checked&gt; &quot;now&quot; &amp; then</title>')
})

test('environment lines parse into targets; bad lines are skipped', () => {
  expect(T.map(t => [t.name, t.host, t.label, t.segment, t.workflow, t.isPublic])).toEqual([
    ['Next', 'app1.corp.example.com', 'app1', 'MyApp.Next', 'deploy-next.yml', false],
    ['Current', 'app2', undefined, 'MyApp.Current', 'deploy-current.yml', false],
    ['Previous', 'app2', undefined, 'MyApp.Previous', 'deploy-previous.yml', false],
    ['Tracker', 'tracker.example.org', 'tracker', undefined, undefined, true],
  ])
  expect(parseTargets(['', 'NoUrl', 'https://only.url/', 'Bad http://'])).toEqual([])
})

test('any configured environment is recognised, not just the defaults', () => {
  const mine = parseTargets(['Stage https://stage.example.org/app/', 'Prod https://example.org/ public'])
  expect(ofCommand('curl https://stage.example.org/app/health', mine)).toEqual(['Stage'])
  expect(ofCommand('curl https://example.org/', mine)).toEqual(['Prod'])
  expect(ofCommand('curl http://app2/MyApp.Current/', mine)).toEqual([])
  // no playwright default configured: a bare spec run is not checked
  expect(ofCommand('npx playwright test', mine, '')).toEqual([])
})

test('a local command that merely mentions an env name reaches no environment', () => {
  expect(targetsOfCommand('ls ~/Current && echo Previous')).toEqual([])
  expect(targetsOfCommand('grep -rn "Current" src/')).toEqual([])
  // a Python heredoc editing files, with the words and even a URL in its body
  const heredoc = [
    "python3 - <<'EOF'",
    "p = '/Users/x/.claude/mods/a/hooks/register.tsx'",
    "s = open(p).read().replace('Current', 'Previous')  # curl http://app2/MyApp.Current/",
    'EOF',
  ].join('\n')
  expect(targetsOfCommand(heredoc)).toEqual([])
  // an env host in a non-network command is just text
  expect(targetsOfCommand('grep app2 notes.md')).toEqual([])
  expect(targetsOfUrl('https://example.com/Current/')).toEqual([])
})

test('a network call to an env host or a browser navigation to it is recognised', () => {
  expect(targetsOfCommand('curl -sk http://app2/MyApp.Current/Login.aspx')).toEqual(['Current'])
  expect(targetsOfCommand('cd x && curl http://app2/MyApp.Previous/')).toEqual(['Previous'])
  expect(targetsOfCommand('curl https://app1.corp.example.com/MyApp.Next/')).toEqual(['Next'])
  expect(targetsOfCommand('wget http://app2/')).toEqual(['Current'])
  expect(targetsOfCommand('curl -H "Authorization: x" https://tracker.example.org/api/issue/ISSUE-1')).toEqual(['Tracker'])
  expect(targetsOfCommand('curl https://status.example.net/status')).toEqual([])
  expect(targetsOfCommand('npx playwright test e2e/tests/checkout.spec.ts')).toEqual(['Next'])
  expect(targetsOfUrl('http://app2/MyApp.Previous/Default.aspx')).toEqual(['Previous'])
})

test('with the VPN off, a curl to an env host is denied and a local command mentioning Current is allowed', { options: OPTS }, async ($, on) => {
  mock.clock(on, { now: 1_000_000 })
  // every probe fails to connect: curl exit 7
  on('process.run', () => ({ value: { exitCode: 7, stdout: '', stderr: '' } }) as never)
  // the real tool must not run: answer Bash ourselves
  on('ui.toast', () => ({ value: undefined }) as never)
  on('tool.call', { tool: 'Bash' }, () => ({ result: { text: 'ran', isError: false } }) as never)

  const denied = await $.tool.call({ tool: 'Bash', command: 'curl -sk http://app2/MyApp.Current/' } as never)
  expect(denied.deny).toContain('Current is unreachable from this machine')
  expect(denied.deny).not.toContain('Mac')

  const local = [
    "python3 - <<'EOF'",
    "open('/tmp/x').write('Current Previous')",
    'EOF',
  ].join('\n')
  const allowed = await $.tool.call({ tool: 'Bash', command: local } as never)
  expect(allowed.deny).toBeUndefined()
})

test('more network tools count when they carry an env host, local text still does not', () => {
  for (const cmd of [
    'ssh app2 ls',
    'rsync -a x app2:/tmp/',
    'ping -c1 app1',
    'nc -z app2 80',
    'dig app2',
    'sudo curl http://app2/MyApp.Current/',
    'FOO=1 wget http://app2/',
    'open http://app2/MyApp.Previous/',
    'python3 -c "import urllib.request as u; u.urlopen(\'http://app2/\')"',
    'node -e "fetch(\'https://app1.corp.example.com/\')"',
    'gh api https://tracker.example.org/x',
  ]) {
    expect(targetsOfCommand(cmd).length).toBeGreaterThan(0)
  }
  expect(targetsOfCommand('git commit -m "fix Current app2 guard"')).toEqual([])
  expect(targetsOfCommand('echo ssh app2 > notes.txt')).toEqual([])
})

test('a public environment is never blocked as an unreachable env, and does not turn on the VPN band', { options: OPTS }, async ($, on) => {
  mock.clock(on, { now: 1_000_000 })
  on('process.run', () => ({ value: { exitCode: 7, stdout: '', stderr: '' } }) as never)
  on('ui.toast', () => ({ value: undefined }) as never)
  on('tool.call', { tool: 'Bash' }, () => ({ result: { text: 'ran', isError: false } }) as never)
  const ran = await $.tool.call({ tool: 'Bash', command: 'curl https://tracker.example.org/api/me' } as never)
  expect(ran.deny).toBeUndefined()
})

test('with the VPN off the band shows the unplugged row and a Check now button on desktop', { options: OPTS }, async ($, on) => {
  mock.clock(on, { now: 1_000_000 })
  on('process.run', () => ({ value: { exitCode: 7, stdout: '', stderr: '' } }) as never)
  on('ui.toast', () => ({ value: undefined }) as never)
  await $.command.run({ command: 'preflight', args: '' } as never)

  const desk = await $.ui.mount({ plugin: 'env-preflight', surface: 'desktop', ...BAND } as never)
  expect(await desk.find({ type: 'Text', text: 'VPN off' })).toBeDefined()
  expect(await desk.find({ type: 'Text', text: 'nothing internal is reachable' })).toBeDefined()
  expect(await desk.find({ type: 'Button', key: 'recheck' })).toBeDefined()
  await desk.unmount()

  const term = await $.ui.mount({ plugin: 'env-preflight', surface: 'terminal', ...BAND } as never)
  expect(await term.find({ type: 'Text', text: 'VPN ✗' })).toBeDefined()
  await term.unmount()
})

test('/preflight reports each configured environment in English', { options: OPTS }, async ($, on) => {
  mock.clock(on, { now: 1_000_000 })
  on('process.run', ($, e) => ({ value: { exitCode: e.argv[0] === 'curl' ? 7 : 1, stdout: '', stderr: '' } }) as never)
  const out = await $.command.run({ command: 'preflight', args: '' } as never)
  const text = (out as { text?: string }).text ?? ''
  expect(text).toContain('Next: UNREACHABLE (VPN?)')
  expect(text).toContain('Tracker: UNREACHABLE')
  expect(text).not.toContain('Tracker: UNREACHABLE (VPN?)')
})

test('out of the box nothing is configured: no call is stopped and /preflight says what to set', async ($, on) => {
  mock.clock(on, { now: 1_000_000 })
  on('process.run', () => ({ value: { exitCode: 7, stdout: '', stderr: '' } }) as never)
  on('tool.call', { tool: 'Bash' }, () => ({ result: { text: 'ran', isError: false } }) as never)

  const ran = await $.tool.call({ tool: 'Bash', command: 'curl -sk http://app2/MyApp.Current/' } as never)
  expect(ran.deny).toBeUndefined()
  const said = await $.command.run({ command: 'preflight', args: '' } as never)
  expect(String((said as { text?: string }).text)).toContain('no environments configured')
})

test('one slow answer does not block: the probe tries again before it calls an env down', { options: OPTS }, async ($, on) => {
  mock.clock(on, { now: 1_000_000 })
  // the first curl to each env times out (exit 28), the retry answers
  const tries: Record<string, number> = {}
  on('process.run', ($, e) => {
    const url = e.argv[e.argv.length - 1] ?? ''
    tries[url] = (tries[url] ?? 0) + 1
    return { value: { exitCode: e.argv[0] === 'curl' && tries[url] === 1 ? 28 : 0, stdout: '', stderr: '' } } as never
  })
  on('ui.toast', () => ({ value: undefined }) as never)
  on('tool.call', { tool: 'Bash' }, () => ({ result: { text: 'ran', isError: false } }) as never)
  const ran = await $.tool.call({ tool: 'Bash', command: 'curl -sk http://app2/MyApp.Current/' } as never)
  expect(ran.deny).toBeUndefined()
  expect(tries['http://app2/MyApp.Current/']).toBe(2)
})

test('a probe that cannot run at all leaves the env unknown and blocks nothing', { options: OPTS }, async ($, on) => {
  mock.clock(on, { now: 1_000_000 })
  on('process.run', () => {
    throw new Error('spawn curl ENOENT')
  })
  on('ui.toast', () => ({ value: undefined }) as never)
  on('tool.call', { tool: 'Bash' }, () => ({ result: { text: 'ran', isError: false } }) as never)
  const ran = await $.tool.call({ tool: 'Bash', command: 'curl -sk http://app2/MyApp.Current/' } as never)
  expect(ran.deny).toBeUndefined()
})

test('with onUnreachable set to warn, a call to an unreachable env runs and a warning shows', { options: { ...OPTS, onUnreachable: 'warn' } }, async ($, on) => {
  mock.clock(on, { now: 1_000_000 })
  on('process.run', () => ({ value: { exitCode: 7, stdout: '', stderr: '' } }) as never)
  const toasts: string[] = []
  on('ui.toast', ($, e) => {
    toasts.push(String((e as { text?: unknown }).text))
    return { value: undefined } as never
  })
  on('tool.call', { tool: 'Bash' }, () => ({ result: { text: 'ran', isError: false } }) as never)
  const ran = await $.tool.call({ tool: 'Bash', command: 'curl -sk http://app2/MyApp.Current/' } as never)
  expect(ran.deny).toBeUndefined()
  expect(toasts.some(t => t.includes('Current unreachable'))).toBe(true)
})

test('only a real 401 status marks an env logged out, not the word Unauthorized', () => {
  expect(isHttp401('HTTP/1.1 401 Unauthorized\r\nContent-Type: text/html')).toBe(true)
  expect(isHttp401('< HTTP/2 401 \n< www-authenticate: Bearer')).toBe(true)
  expect(isHttp401('{"status-code": 401, "message": "no token"}')).toBe(true)
  expect(isHttp401('HTTP/1.1 200 OK\n\n{"error": "Unauthorized access is logged"}')).toBe(false)
  expect(isHttp401('test: rejects an Unauthorized user ... ok')).toBe(false)
  expect(isHttp401('HTTP/1.1 4010')).toBe(false)
  expect(isHttp401('took 401 ms')).toBe(false)
})

test('a curl whose body merely says Unauthorized leaves the env logged in', { options: OPTS }, async ($, on) => {
  mock.clock(on, { now: 1_000_000 })
  on('process.run', () => ({ value: { exitCode: 0, stdout: '', stderr: '' } }) as never)
  const toasts: string[] = []
  on('ui.toast', ($, e) => {
    toasts.push(String((e as { text?: unknown }).text))
    return { value: undefined } as never
  })
  // the API path answers 401, the page answers 200 with the word in its body
  // (`text` is what the engine sets: the result as the model reads it)
  on('tool.call', { tool: 'Bash' }, ($, e) => {
    const text = String((e as { command?: unknown }).command).endsWith('/api')
      ? 'HTTP/1.1 401 Unauthorized'
      : 'HTTP/1.1 200 OK\n\nUnauthorized users see a login link'
    return { result: { stdout: text, stderr: '', interrupted: false }, text } as never
  })
  await $.tool.call({ tool: 'Bash', command: 'curl -si http://app2/MyApp.Current/' } as never)
  expect(toasts.some(t => t.includes('401'))).toBe(false)

  await $.tool.call({ tool: 'Bash', command: 'curl -si http://app2/MyApp.Current/api' } as never)
  expect(toasts.some(t => t.includes('Current answered 401'))).toBe(true)
})

test('the environments row goes above other mods\' rows in the band', { options: OPTS }, async ($, on) => {
  mock.clock(on, { now: 1_000_000 })
  on('process.run', () => ({ value: { exitCode: 0, stdout: '', stderr: '' } }) as never)
  await $.command.run({ command: 'preflight', args: '' } as never)
  const other = { plugin: 'session-line', tree: { type: 'Text', props: {}, children: ['other-mod-row'] } }
  const mine = { plugin: 'env-preflight', tree: { type: 'Text', props: {}, children: ['env-row'] } }
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({
      plugin: 'env-preflight',
      surface,
      component: 'AbovePromptList',
      props: { ...BAND.props, isCollapsed: false, rows: [other, mine] },
    } as never)
    const texts = (await ui.findAll({ type: 'Text' })).map(t => JSON.stringify(t))
    const at = (s: string) => texts.findIndex(t => t.includes(s))
    expect(at('env-row')).toBeGreaterThanOrEqual(0)
    expect(at('env-row')).toBeLessThan(at('other-mod-row'))
    await ui.unmount()
  }
})

test('with bandPosition set to default, the band keeps the load order', { options: { ...OPTS, bandPosition: 'default' } }, async ($, on) => {
  mock.clock(on, { now: 1_000_000 })
  on('process.run', () => ({ value: { exitCode: 0, stdout: '', stderr: '' } }) as never)
  const other = { plugin: 'session-line', tree: { type: 'Text', props: {}, children: ['other-mod-row'] } }
  const mine = { plugin: 'env-preflight', tree: { type: 'Text', props: {}, children: ['env-row'] } }
  const ui = await $.ui.mount({
    plugin: 'env-preflight',
    surface: 'desktop',
    component: 'AbovePromptList',
    props: { ...BAND.props, isCollapsed: false, rows: [other, mine] },
  } as never)
  const texts = (await ui.findAll({ type: 'Text' })).map(t => JSON.stringify(t))
  const at = (s: string) => texts.findIndex(t => t.includes(s))
  expect(at('other-mod-row')).toBeGreaterThanOrEqual(0)
  expect(at('other-mod-row')).toBeLessThan(at('env-row'))
  await ui.unmount()
})
