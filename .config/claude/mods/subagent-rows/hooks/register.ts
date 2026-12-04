// Replaces the deprecated subagentStatusLine setting: draws each subagent's or
// teammate's row in the terminal's agent panel from the AgentRow props.
import type { Register } from 'claude-code'
import { formatRow, Tracker } from './row'

// The subagentStatusLine command was re-run every 5 s. The engine re-asks a row
// when its props change (token counts are read every 5 s), but an agent waiting
// on a long tool call changes nothing, so elapsed time is refreshed on this tick.
const REFRESH_MS = 5000

export const register: Register = on => {
  const tracker = new Tracker()

  on('session.start', ($, e, next) => {
    // A hot reload stops the previous environment's timers.
    $.clock.every(REFRESH_MS, () => {
      if (tracker.hasLive()) $.ui.invalidate('ui.render')
    })
    return next(e)
  })

  on('ui.render', { component: 'AgentRow' }, async ($, e, next) => {
    // subagentStatusLine only drew the terminal; leave VS Code's Focus view and
    // the other surfaces to the engine.
    if (e.surface !== 'terminal') return next(e)
    const body = formatRow(e.props, await $.clock.now(), tracker)
    return next({ ...e, props: { ...e.props, body } })
  })
}
