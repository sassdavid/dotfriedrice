// Formats one AgentRow body: `● name [type] (+2) ·progress 1m5s 42% +3k $0.42 ·high opus-5-6 description`.
// Pure apart from the Tracker, so tests can call it with a fixed clock.
import type { RenderPropsOf } from 'claude-code'

export type AgentRowProps = RenderPropsOf['AgentRow']

type Segment = readonly [sgr: string, text: string]

const ESC = '\u001b'

const paint = ([sgr, text]: Segment): string => `${ESC}[${sgr}m${text}${ESC}[0m`

// Width in code points, as the jq version counted it. The glyphs used here are
// all single-width.
const width = (s: string): number => [...s].length

const clip = (s: string, max: number): string => {
  const chars = [...s]
  return chars.length > max ? `${chars.slice(0, max - 1).join('')}…` : s
}

// Names, labels and descriptions can come from a model. A body may carry SGR and
// OSC 8 escapes and a line break makes the row taller, so control characters
// (C0, DEL, C1) and runs of whitespace become one space.
export const clean = (s: string | undefined): string =>
  (s ?? '')
    // eslint-disable-next-line no-control-regex -- stripping them is the point
    .replace(/[\u0000-\u001f\u007f-\u009f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

// `status` is the loop's state (AgentStatus). The subagentStatusLine input only
// had the task status, so `waiting` is new; `idle` and `pending` keep the
// unknown-state glyph.
const icon = (status: AgentRowProps['status']): Segment => {
  switch (status) {
    case 'completed':
      return ['32', '✓']
    case 'failed':
      return ['31', '✗']
    // Stopped by you or by Claude, not an error: dim, unlike failed.
    case 'killed':
      return ['2', '⊘']
    case 'running':
      return ['33', '●']
    // Held on its own background work or a plan approval.
    case 'waiting':
      return ['33', '◐']
    default:
      return ['2', '◦']
  }
}

export const isEnded = (status: AgentRowProps['status']): boolean =>
  status === 'completed' || status === 'failed' || status === 'killed'

export const elapsed = (startTime: number, now: number): string | undefined => {
  if (!Number.isFinite(startTime)) return undefined
  const s = Math.floor((now - startTime) / 1000)
  if (s < 0) return undefined
  if (s < 60) return `${s}s`
  if (s < 3600) return `${Math.floor(s / 60)}m${s % 60}s`
  return `${Math.floor(s / 3600)}h${Math.floor((s % 3600) / 60)}m`
}

const ctx = (used: number, size: number | undefined): Segment | undefined => {
  if (!size || size <= 0) return undefined
  const pct = Math.floor(((used || 0) * 100) / size)
  return [pct >= 90 ? '31' : pct >= 70 ? '33' : '32', `${pct}%`]
}

const tokens = (n: number): Segment | undefined =>
  (n || 0) < 1000 ? undefined : ['2', `${Math.floor(n / 1000)}k`]

// tokenSamples holds up to the last 16 tokenCount readings, oldest first.
// Growth since the first sample, in whole k.
const growth = (samples: readonly number[] | undefined): Segment | undefined => {
  if (!Array.isArray(samples) || samples.length < 2) return undefined
  const k = Math.floor((samples[samples.length - 1] - samples[0]) / 1000)
  return k >= 1 ? ['2', `+${k}k`] : undefined
}

// What /cost was credited for the agent's own requests, its subagents' not
// included. An estimate at list price; `~` marks a model with no known price.
// Under a cent it is noise.
const cost = (c: AgentRowProps['cost']): Segment | undefined => {
  if (!c || !(c.usd >= 0.01)) return undefined
  return ['2', `${c.hasUnknownPrice ? '~' : ''}$${c.usd.toFixed(2)}`]
}

// Profile ARNs keep only the id; Bedrock IDs drop the routing prefix and suffixes.
export const shortModel = (id: string): string =>
  (id.split('/').pop() ?? id)
    .replace(/-v1:0$/, '')
    .replace(/^(global|us|eu|apac|us-gov)\.anthropic\./, '')
    .replace(/^anthropic\./, '')
    .replace(/^claude-/, '')

// Module state, lost on a hot reload, which only restarts the ended clocks.
export class Tracker {
  // When each ended agent was first drawn as ended, so its elapsed time stops.
  private readonly endedAt = new Map<string, number>()
  // Agents whose elapsed time still moves.
  private readonly live = new Set<string>()
  // The agent that spawned each one, absent for the main loop's.
  private readonly parents = new Map<string, string | undefined>()

  observe(props: AgentRowProps, now: number): number {
    this.prune(props.rowIds)
    this.parents.set(props.id, props.parentId)
    if (isEnded(props.status)) {
      this.live.delete(props.id)
      let at = this.endedAt.get(props.id)
      if (at === undefined) {
        at = now
        this.endedAt.set(props.id, at)
      }
      return at
    }
    // A message can resume an ended agent under the same id.
    this.endedAt.delete(props.id)
    this.live.add(props.id)
    return now
  }

  hasLive(): boolean {
    return this.live.size > 0
  }

  // How many levels a row is nested. A parent not drawn yet counts as top-level,
  // so a row asked before its parent is one level too shallow until the next tick.
  depth(props: AgentRowProps): number {
    const seen = new Set<string>([props.id])
    let levels = 0
    for (let id = props.parentId; id !== undefined && !seen.has(id); id = this.parents.get(id)) {
      seen.add(id)
      levels++
    }
    return levels
  }

  // Agents still at work anywhere below this row. The panel draws nested rows only
  // once their parent is opened, and `body` replaces the engine's own (+N) mark.
  // A child asked after its parent is counted on the next tick.
  descendants(id: string): number {
    let n = 0
    for (const other of this.live) {
      const seen = new Set<string>([other])
      for (let up = this.parents.get(other); up !== undefined && !seen.has(up); up = this.parents.get(up)) {
        if (up === id) {
          n++
          break
        }
        seen.add(up)
      }
    }
    return n
  }

  private prune(rowIds: readonly string[] | undefined): void {
    if (!Array.isArray(rowIds)) return
    const keep = new Set(rowIds)
    for (const id of this.live) if (!keep.has(id)) this.live.delete(id)
    for (const id of this.endedAt.keys()) if (!keep.has(id)) this.endedAt.delete(id)
    for (const id of this.parents.keys()) if (!keep.has(id)) this.parents.delete(id)
  }
}

export const formatRow = (props: AgentRowProps, now: number, tracker?: Tracker): string => {
  const clockAt = tracker ? tracker.observe(props, now) : now
  const name = clean(props.name) || clean(props.type) || 'agent'
  const type = clean(props.type)
  const description = clean(props.description)
  const label = clean(props.label)
  const age = elapsed(props.startTime, clockAt)

  const segments: Segment[] = [icon(props.status), ['1', name]]
  // The default type is noise, and an unnamed agent already shows its type as the name.
  if (type !== '' && type !== 'general-purpose' && type !== name) segments.push(['36', `[${type}]`])
  const below = tracker?.descendants(props.id) ?? 0
  if (below > 0) segments.push(['2', `(+${below})`])
  // label is the progress summary, or a copy of description when there is none,
  // which the description segment below already shows.
  if (label !== '' && label !== name && label !== description) segments.push(['2', `·${label}`])
  if (age !== undefined) segments.push(['2', age])
  const usage = ctx(props.tokenCount, props.contextWindowSize) ?? tokens(props.tokenCount)
  if (usage) segments.push(usage)
  const grew = growth(props.tokenSamples)
  if (grew) segments.push(grew)
  const spent = cost(props.cost)
  if (spent) segments.push(spent)
  // `effort` is only what the agent's definition or call set. The last request
  // has the level that was sent, the session's or the model's own included.
  const effort = props.lastRequest?.effort ?? props.effort
  if (effort !== undefined) segments.push(['2', `·${effort}`])
  if (props.model) segments.push(['2', shortModel(props.model)])

  // The description gets whatever width the fixed segments leave: one space
  // between segments, one before the description. A nested row's connector
  // takes two more columns per level.
  const levels = tracker ? tracker.depth(props) : props.parentId ? 1 : 0
  const columns = (props.columns ?? 80) - 2 * levels
  const used = segments.reduce((n, [, text]) => n + width(text), 0) + segments.length
  const room = columns - used - 1
  if (description !== '' && room > 4) segments.push(['2', clip(description, room)])

  return segments.map(paint).join(' ')
}
