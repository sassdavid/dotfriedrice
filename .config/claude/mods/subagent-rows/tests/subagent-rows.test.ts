import type { On } from 'claude-code'
import { describe, expect, mock, test } from 'claude-code/testing'
import { type AgentRowProps, clean, elapsed, formatRow, shortModel, Tracker } from '../hooks/row'

const NOW = 1_800_000_000_000

// eslint-disable-next-line no-control-regex -- matches SGR escapes
const strip = (s: string): string => s.replace(/\u001b\[[0-9;]*m/g, '')

const row = (over: Partial<AgentRowProps> = {}): AgentRowProps =>
  ({
    id: 'a1',
    description: 'Find the retry policy',
    type: 'Explore',
    status: 'running',
    kind: 'local_agent',
    taskStatus: 'running',
    label: 'Find the retry policy',
    startTime: NOW - 65_000,
    cwd: '/tmp/repo',
    model: 'global.anthropic.claude-opus-5-6',
    contextWindowSize: 1_000_000,
    tokenCount: 420_000,
    tokenSamples: [400_000, 410_000, 420_000],
    hasRow: true,
    rowIds: ['a1'],
    columns: 120,
    isHidden: false,
    ...over,
  }) as AgentRowProps

describe('formatRow', () => {
  test('an unnamed Explore agent: type as name, no duplicate label', () => {
    expect(strip(formatRow(row(), NOW))).toBe('● Explore 1m5s 42% +20k opus-5-6 Find the retry policy')
  })

  test('a named agent shows its type, progress summary and effort', () => {
    const out = strip(
      formatRow(row({ name: 'auditor', type: 'code-reviewer', label: 'Reading src/retry.ts', effort: 'high' }), NOW),
    )
    expect(out).toBe('● auditor [code-reviewer] ·Reading src/retry.ts 1m5s 42% +20k ·high opus-5-6 Find the retry policy')
  })

  test('general-purpose is not repeated as a type', () => {
    expect(strip(formatRow(row({ name: 'w', type: 'general-purpose' }), NOW))).toMatch(/^● w 1m5s/)
  })

  test('each status has its glyph and color', () => {
    const glyph = (status: AgentRowProps['status']) => formatRow(row({ status }), NOW).split(' ')[0]
    expect(glyph('completed')).toBe('\u001b[32m✓\u001b[0m')
    expect(glyph('failed')).toBe('\u001b[31m✗\u001b[0m')
    expect(glyph('killed')).toBe('\u001b[2m⊘\u001b[0m')
    expect(glyph('running')).toBe('\u001b[33m●\u001b[0m')
    expect(glyph('waiting')).toBe('\u001b[33m◐\u001b[0m')
    expect(glyph('idle')).toBe('\u001b[2m◦\u001b[0m')
    expect(glyph('pending')).toBe('\u001b[2m◦\u001b[0m')
  })

  test('context share colors at 70% and 90%; raw tokens without a window', () => {
    const usage = (over: Partial<AgentRowProps>) => formatRow(row({ tokenSamples: [], ...over }), NOW).split(' ')[3]
    expect(usage({ tokenCount: 690_000 })).toBe('\u001b[32m69%\u001b[0m')
    expect(usage({ tokenCount: 700_000 })).toBe('\u001b[33m70%\u001b[0m')
    expect(usage({ tokenCount: 900_000 })).toBe('\u001b[31m90%\u001b[0m')
    expect(strip(formatRow(row({ contextWindowSize: undefined, model: undefined, tokenSamples: [] }), NOW))).toBe(
      '● Explore 1m5s 420k Find the retry policy',
    )
    expect(strip(formatRow(row({ contextWindowSize: undefined, model: undefined, tokenCount: 999, tokenSamples: [] }), NOW))).toBe(
      '● Explore 1m5s Find the retry policy',
    )
  })

  test('cost shows from one cent, marked when a price is unknown', () => {
    const out = (cost: AgentRowProps['cost']) => strip(formatRow(row({ cost }), NOW))
    expect(out({ usd: 0.424 })).toBe('● Explore 1m5s 42% +20k $0.42 opus-5-6 Find the retry policy')
    expect(out({ usd: 12.5, hasUnknownPrice: true })).toContain(' ~$12.50 ')
    expect(strip(formatRow(row({ cost: { usd: 0.424 }, effort: 'high' }), NOW))).toContain(' +20k $0.42 ·high opus-5-6 ')
    expect(out({ usd: 0.009 })).not.toContain('$')
    expect(out(undefined)).not.toContain('$')
  })

  test('the effort the last request carried wins over the one set for the agent', () => {
    const lastRequest = { at: NOW, model: 'claude-opus-5-6', effort: 'medium' } as const
    expect(strip(formatRow(row({ lastRequest }), NOW))).toContain(' ·medium opus-5-6 ')
    expect(strip(formatRow(row({ lastRequest, effort: 'max' }), NOW))).toContain(' ·medium opus-5-6 ')
    expect(strip(formatRow(row({ effort: 'max' }), NOW))).toContain(' ·max opus-5-6 ')
  })

  test('the description gets the room left, and is dropped under 5 columns', () => {
    // Fixed part "● Explore 1m5s 42% +20k opus-5-6" is 32 columns, plus one space each side.
    // With no progress summary, label is a copy of description.
    const description = 'abcdefghijklmnopqrstuvwxyz'
    const label = description
    expect(strip(formatRow(row({ description, label, columns: 45 }), NOW))).toBe('● Explore 1m5s 42% +20k opus-5-6 abcdefghij…')
    expect(strip(formatRow(row({ description, label, columns: 38 }), NOW))).toBe('● Explore 1m5s 42% +20k opus-5-6')
    // A nested row gives two columns to its connector.
    expect(strip(formatRow(row({ description, label, columns: 45, parentId: 'p' }), NOW))).toBe(
      '● Explore 1m5s 42% +20k opus-5-6 abcdefgh…',
    )
  })

  test('model text cannot add escapes or line breaks', () => {
    const out = formatRow(row({ name: 'x\u001b[31mevil', label: 'line one\nline two\u0007', description: 'd\r\ne' }), NOW)
    // eslint-disable-next-line no-control-regex -- asserts their absence
    expect(out).not.toMatch(/[\n\r\u0007]/)
    expect(strip(out)).toBe('● x [31mevil [Explore] ·line one line two 1m5s 42% +20k opus-5-6 d e')
  })

  test('elapsed formats seconds, minutes and hours, and skips a future start', () => {
    expect(elapsed(NOW - 9_000, NOW)).toBe('9s')
    expect(elapsed(NOW - 3_599_000, NOW)).toBe('59m59s')
    expect(elapsed(NOW - 3_725_000, NOW)).toBe('1h2m')
    expect(elapsed(NOW + 5_000, NOW)).toBeUndefined()
  })

  test('model ids: Bedrock prefixes and suffixes, profile ARNs, plain ids', () => {
    expect(shortModel('global.anthropic.claude-haiku-5-5')).toBe('haiku-5-5')
    expect(shortModel('us.anthropic.claude-sonnet-4-5-20250929-v1:0')).toBe('sonnet-4-5-20250929')
    expect(shortModel('arn:aws:bedrock:us-west-2:123456789012:application-inference-profile/ywarlttl1e63')).toBe('ywarlttl1e63')
    expect(shortModel('claude-fable-5-2')).toBe('fable-5-2')
  })

  test('clean collapses control characters and whitespace', () => {
    expect(clean(' a\t\tb\u0085c ')).toBe('a b c')
    expect(clean(undefined)).toBe('')
  })
})

describe('Tracker', () => {
  test('an ended agent keeps the elapsed time it ended with', () => {
    const t = new Tracker()
    expect(strip(formatRow(row(), NOW, t))).toContain(' 1m5s ')
    expect(t.hasLive()).toBe(true)
    expect(strip(formatRow(row({ status: 'completed' }), NOW + 10_000, t))).toContain(' 1m15s ')
    expect(strip(formatRow(row({ status: 'completed' }), NOW + 600_000, t))).toContain(' 1m15s ')
    expect(t.hasLive()).toBe(false)
  })

  test('a resumed agent counts again, and rows that went are forgotten', () => {
    const t = new Tracker()
    formatRow(row({ status: 'completed' }), NOW, t)
    expect(strip(formatRow(row(), NOW + 30_000, t))).toContain(' 1m35s ')
    formatRow(row({ id: 'b', rowIds: ['b'] }), NOW, t)
    expect(t.hasLive()).toBe(true)
    formatRow(row({ id: 'b', rowIds: ['b'], status: 'failed' }), NOW, t)
    expect(t.hasLive()).toBe(false)
  })
})

describe('nesting', () => {
  const description = 'abcdefghijklmnopqrstuvwxyz'
  const rowIds = ['a', 'b', 'c']
  const nested = (id: string, parentId?: string) => row({ id, parentId, rowIds, description, label: description, columns: 45 })
  const tail = (out: string) => strip(out).split(' ').at(-1)

  test('each level gives two columns to its connector', () => {
    const t = new Tracker()
    expect(tail(formatRow(nested('a'), NOW, t))).toBe('abcdefghij…')
    expect(tail(formatRow(nested('b', 'a'), NOW, t))).toBe('abcdefgh…')
    expect(tail(formatRow(nested('c', 'b'), NOW, t))).toBe('abcdef…')
  })

  test('a row counts the agents still at work below it', () => {
    const t = new Tracker()
    const draw = (id: string, parentId?: string, status: AgentRowProps['status'] = 'running') =>
      strip(formatRow(row({ id, parentId, rowIds, status }), NOW, t))
    draw('a')
    draw('b', 'a')
    draw('c', 'b')
    expect(draw('a')).toMatch(/^● Explore \(\+2\) 1m5s /)
    expect(draw('b', 'a')).toMatch(/^● Explore \(\+1\) 1m5s /)
    expect(draw('c', 'b')).toMatch(/^● Explore 1m5s /)
    draw('c', 'b', 'completed')
    expect(draw('a')).toMatch(/^● Explore \(\+1\) /)
    draw('b', 'a', 'completed')
    expect(draw('a')).toMatch(/^● Explore 1m5s /)
  })

  test('a parent cycle ends, and a row does not count itself', () => {
    const t = new Tracker()
    formatRow(nested('a', 'b'), NOW, t)
    const out = strip(formatRow(nested('b', 'a'), NOW, t))
    expect(out).toContain(' (+1) ')
    expect(t.depth(nested('b', 'a'))).toBe(1)
  })
})

describe('the AgentRow hook', () => {
  const MOUNT = { plugin: 'subagent-rows', component: 'AgentRow' } as const

  // The test's own hook sits beneath the plugin, where the engine would draw,
  // so it sees the props the plugin handed down.
  const capture = (on: On) => {
    const bodies: (string | undefined)[] = []
    on('ui.render', { component: 'AgentRow' }, (_, e, next) => {
      bodies.push(e.props.body)
      return next(e)
    })
    return bodies
  }

  test('the terminal gets the body, and the engine still draws the row', async ($, on) => {
    mock.clock(on, { now: NOW })
    const bodies = capture(on)
    const ui = await $.ui.mount({ ...MOUNT, surface: 'terminal', props: row({ name: 'auditor' }) })
    expect(bodies.map(b => strip(b ?? ''))).toEqual(['● auditor [Explore] 1m5s 42% +20k opus-5-6 Find the retry policy'])
    expect(await ui.drawn()).toMatchObject({ type: 'engine' })
    await ui.unmount()
  })

  test('other surfaces are left to the engine', async ($, on) => {
    mock.clock(on, { now: NOW })
    const bodies = capture(on)
    const ui = await $.ui.mount({ ...MOUNT, surface: 'vscode', props: row({ name: 'auditor' }) })
    expect(bodies).toEqual([undefined])
    await ui.unmount()
  })

  test('a live row is redrawn every 5 s, an ended one is not', async ($, on) => {
    const clock = mock.clock(on, { now: NOW })
    const bodies = capture(on)
    // Nothing of the engine sits beneath the plugin in a test: answer for it.
    on('session.start', (_, e) => ({ cwd: e.cwd }))
    await $.session.start({ cwd: '/tmp/repo', surface: 'terminal', isInteractive: true })
    const ui = await $.ui.mount({ ...MOUNT, surface: 'terminal', props: row() })
    await clock.advance(5_000)
    expect(bodies.map(b => strip(b ?? '').split(' ')[2])).toEqual(['1m5s', '1m10s'])
    await ui.unmount()

    const ended = await $.ui.mount({ ...MOUNT, surface: 'terminal', props: row({ id: 'b', rowIds: ['b'], status: 'completed' }) })
    const before = bodies.length
    await clock.advance(15_000)
    expect(bodies.length).toBe(before)
    await ended.unmount()
  })
})
