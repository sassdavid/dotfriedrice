# Claude Code changelog review

Last reviewed: **2.1.358**, reviewed 2026-12-30.
Next review starts at the first `## ` heading above `## 2.1.358`.

Sources:

- https://raw.githubusercontent.com/anthropics/claude-code/main/CHANGELOG.md
- https://code.claude.com/docs/en/env-vars.md, https://code.claude.com/docs/en/settings-reference.md
- https://code.claude.com/docs/en/statusline.md, for the status line input fields
- https://code.claude.com/docs/en/amazon-bedrock.md and model-config.md, for pins, 1M and
  `modelOverrides`; network-config.md for the stream watchdogs
- the installed binary, for anything the docs leave out. Since 2.1.339 it is compiled
  ahead of time: `strings(1)` fails on it ("malformed object") and its string table no
  longer keeps the settings schema in order. Search it with a byte-level regex instead,
  and read the settings key order from Claude Code's own rewrite (the recipe is in the
  `claude_switch` comment above `settings_key_order`)
- for the `subagent-rows` mod: https://code.claude.com/docs/en/plugins/mods/reference.md
  (render sites), plugins/create.md (skills-directory plugins) and the `AgentRow` props
  in https://github.com/anthropics/claude-code/blob/main/mods/types/claude-code.d.ts
- Context7's Claude Code docs lag behind: on 2026-12-04 they still described the
  pre-2.1.336 `used_percentage`. Read the code.claude.com `.md` pages instead.

`claude_switch` does no migration. When a key is retired, edit the settings files by
hand; the script only writes the keys it owns.

## 2.1.348 to 2.1.358

New models: Opus 5.6 and Sonnet 5.6 (2.1.354), at the 5.5 prices ($4/$20 and $2/$10 per
Mtok). 2.1.350, 2.1.351 and 2.1.355 to 2.1.357 list only bug fixes. No setting used here
is retired.

Applied:

- Opus 5.6 and Sonnet 5.6 are the pins in every provider mode. `models.json` has a rank-1
  row for each, and platform mode hard-codes the plain IDs. `fallbackModel` is now Opus
  5.5, then Sonnet 5.6.
  - Effort `high` for both in every profile and in the baseline. They default to `medium`,
    and a level saved for 5.5 doesn't carry over (model-config.md).
  - Opus 5.6 needs the Bedrock data retention mode `aws_review`, set per region
    (amazon-bedrock.md). us-west-2 has had it since 2026-12-22. AWS keeps prompts and
    replies for up to 30 days and may review flagged ones.
  - Mantle has no 5.6 yet (2.1.354). `--mantle` stays off by default.
- Removed from `models.json`: Opus 4.8 and 4.7, Sonnet 4.6 and 4.5, Haiku 4.5, Fable 5.
  Their `map-*` profiles left Terraform on 2026-12-22, and the account has no model
  agreement for them.
- The `bedrock-app` mode is gone from `claude_switch`, with its ARN discovery, the
  `foundationModel` and `capabilities` columns of `models.json`, and the ARN segment of
  the status line.
  - Why: it existed to put Bedrock spend under the MAP tag. It never could: no SSO policy
    allows `application-inference-profile/*`, so every call got AccessDenied. The
    profiles had no invocation in 150 days, and MAP is not wanted for Bedrock.
  - A `settings_bedrock_app.json.local` left on a machine is unused: delete it by hand.
- `claude_switch` states its required flags in the usage spec (`required_if_eq`) instead
  of in shell, and warns on a usage older than 8.0. Checked on usage 8.0.0, for each mode
  with and without its flags.
- Fable 5.2 and 5.1 stay in the table but have no model agreement in the account either,
  so `/model fable` is not expected to work on Bedrock. Left so by choice.
- `subagent-rows` 1.1.0, from props that `AgentRow` has in the current type declarations:
  - The agent's own cost (`$0.42`), hidden under a cent, `~` when a price is unknown. The
    default limit on concurrent subagents went from 20 to 64 (2.1.349).
  - The effort the last request carried, before the one set for the agent. An agent that
    inherits its level used to show none.
  - The description's width counts every nesting level, not one.
  - `(+N)`, the agents still at work below a row. The panel shows nested rows only once
    their parent is opened (sub-agents.md), and the mod's `body` had replaced the engine's
    own count.
  - `claude plugin validate` and 20 tests pass. Each new part was broken on purpose, and
    its test failed.
  - Live on 2.1.358, in a session already open when the mod changed:
    `● Explore 6s 3% +35k $0.19 ·high opus-5-6 Test the subagent row display`. With
    three nested levels, the rows showed `(+2)`, `(+1)` and no count, and all three
    descriptions were cut with `…` at the same column.
- Settings key order in the 2.1.358 binary: unchanged, read back with the recipe in
  `claude_switch`, all 39 keys.
- Checked: a `claude_switch` run after the refactor leaves the `bedrock` and `platform`
  files byte-identical, and a fresh bootstrap of `bedrock` equals the real file.
  `claude -p` answered on both 5.6 models with the `bedrock` and `platform` profiles.
  shellcheck, shfmt and `usage lint --warnings-as-errors` pass.

Checked and left as they are:

- Status line: statusline.md lists no new input field.
- Advisor: deprecated, off from 2027-01-05 on subscriptions and 2027-01-20 on Platform on
  AWS. No profile sets `advisorModel`; it is only a name in `settings_key_order`.
- `MEMORY.md` is no longer presented to Claude as instructions to follow exactly
  (2.1.348). Rules that must hold belong in `CLAUDE.md`.
- `/doctor prompt-audit` now also checks saved memories (2.1.354). Not run yet.
- Fullscreen scroll acceleration is off by default in Ghostty (2.1.352).
  `wheelScrollAccelerationEnabled: true` brings it back; not needed so far.
- Shift+Up/Down for effort works on the cloud profiles (2.1.354), not on personal, where
  `DO_NOT_TRACK=1` stops feature-flag fetching.
- New opt-in knobs stay unset: `CLAUDE_CODE_WEB_SEARCH_MODEL` (2.1.349),
  `CLAUDE_CODE_MAX_TOOL_USE_CONCURRENCY` (2.1.348),
  `CLAUDE_CODE_RESTORE_CONFIG_FROM_BACKUP` (2.1.348), `sandbox.filesystem.ask` (2.1.354)
  and `sandbox.network.allowLocalPorts` (2.1.352; no profile uses the sandbox).
- Not relevant here: self-hosted runner, Claude apps gateway, VS Code, web and Windows
  items.

## 2.1.337 to 2.1.347

The changelog has no 2.1.338 or 2.1.342 to 2.1.344 entries. No setting is retired or
required, and no new model is added.

Applied:

- The personal-only changes of 2026-12-14 now reach every profile, by hand in the three
  `.local` files and the example: `obsidian@obsidian-skills` in `enabledPlugins`, its
  `obsidian-skills` marketplace pinned to `ref` 1.2.4, `pluginConfigs` with
  `cc-plugin-agents-md@builtin` set to `claude-md-and-agents-md`, and the two vault
  `Read` allow rules. `CLAUDE.md` and the vault skill are links under
  `~/.claude`, so they already applied to every profile. The plugin itself is installed
  once in the shared `~/.claude/plugins`.
  - Since 2026-12-15 there is a third rule, `Read(~/Documents/Obsidian/vault/Docs/**)`,
    in all five settings files, and the skill is `vault-notes` (was `vault-runbook`),
    because it now covers docs as well as runbooks.
  - Not in the `claude_switch` baseline, by choice: a `/plugin` or `/config` change made
    in one profile survives later switches, as for the other plugins.
- Fable 5.2 effort `high` in every profile and in the baseline. Personal already had it;
  Fable 5.2, like Opus 5.5 and Sonnet 5.5, defaults to `medium` (model-config.md).
- `settings_key_order` gains `modelPicker` (after `modelOverrides`) and `pluginConfigs`
  (after `advisorModel`). Personal was reordered to match; its values are unchanged.
  - How it was read: the `strings` recipe no longer works on the AOT binary. Instead, a
    scratch `CLAUDE_CONFIG_DIR` got a settings file holding all 39 keys in reverse
    order, and `claude plugin disable subagent-rows@skills-dir --scope user` made 2.1.347
    rewrite it. All 39 keys came back, in exactly the listed order. The comment in
    `claude_switch` now gives this recipe.
- Checked with a scratch `HOME` and `DOTFRIEDRICE_PATH`: every mode leaves the edited
  `.local` files byte-identical; a copy with its keys and `env` reversed comes back
  byte-identical; a fresh bootstrap of `bedrock` and `platform` from an example without
  the Fable pin reproduces them. shellcheck and shfmt pass.
- `subagent-rows`: `claude plugin validate` and the 15 `claude plugin test` tests pass on
  2.1.347. Since 2.1.347 its load line no longer shows in the transcript.

Checked and left as they are:

- Status line: statusline.md lists no new input field. 2.1.347 stops reporting a cache
  miss after an advisor call, which the script's miss segment simply benefits from.
- First-response wait on Bedrock now ends at 5 minutes "unless raised with
  `CLAUDE_STREAM_IDLE_TIMEOUT_MS`" (2.1.347). With `CLAUDE_ENABLE_BYTE_WATCHDOG_BEDROCK=1`
  the first-byte deadline follows that variable (network-config.md), so here it is
  10 minutes. Platform on AWS runs the deadline natively with the same variable.
- Safeguard model switching (2.1.345): Fable 5.2 drops to Fable 5.1 and Opus 5.5 to
  Opus 5. Both bedrock modes have `modelOverrides` rows for those IDs, and platform uses
  plain IDs.
- `/model` on Bedrock now also lists versions older than a pin (2.1.345) and has Haiku
  5.5 (2.1.339). `modelPicker` (a user setting since 2.1.242) could curate it; not set.
- One more beta header on Bedrock requests (2.1.347). No profile sets a proxy or base
  URL, so `CLAUDE_CODE_DISABLE_EXPERIMENTAL_BETAS` stays unset. Set it only if a
  network proxy starts refusing requests.
- Numeric env values now honour `k` (2.1.339) and ignore durations like `60s`. Every
  value here is a plain integer.
- `/btw` follows `promptCacheTtl` (2.1.339), which the cloud profiles set to `1h`.
- claude.ai plugins and skills now sync with `DO_NOT_TRACK` set (2.1.341). On personal
  that brings in the `anthropic-skills:*` skills from the account.
- Breaking changes that touch nothing here: `CLAUDE_CONFIG_DIR` stops loading
  `~/.claude` instructions (2.1.347; no profile uses it, the symlink does the
  switching); `Bash(rm *)`-style allow rules no longer cover `xargs` (no Bash allow
  rules); TLS refusing non-CA roots (no profile sets `NODE_EXTRA_CA_CERTS`).
- New opt-in knobs stay unset: `CLAUDE_CODE_DISABLE_MCP_TASKS` (2.1.347, not yet in
  env-vars.md), `CLAUDE_CODE_DISABLE_ACCOUNT_DIALOG` (2.1.339),
  `CLAUDE_CODE_DISABLE_UNCHECKED_ACTIONS_ERROR` (2.1.337), `OTEL_LOG_SYSTEM_PROMPTS`
  (2.1.346), `sandbox.allowNewRepositories` (2.1.346; no profile uses the sandbox),
  `customHeadersHelper` (2.1.341, gateways only).
- Not relevant here: self-hosted runner, Claude apps gateway, Enterprise Admin Console
  and managed-only keys (`inferenceIdpOidc`, `disableDirectMcpSkills`,
  `lockedEffortLevel`, `webFetchAllowRulesSkipAsk`), VS Code, web and Windows items.

## 2.1.328 to 2.1.336

No new models. `subagentStatusLine` is replaced by a mod, and every profile now uses a
1M auto-compact window.

Applied:

- `subagentStatusLine` is replaced by the `subagent-rows` mod in
  `.config/claude/mods/subagent-rows/`. The condition set in the 2.1.327 note was met:
  `AgentRow` is in the mods reference's render-sites table (v2.1.326 and later). The
  key is also gone from settings-reference and statusline.md. The 2.1.336 binary still
  runs it, prints the deprecation notice, and gives no removal date.
  - What it does: the mod hooks `ui.render` for `AgentRow` on the `terminal` surface and
    passes `body` down. It ports the jq script with the same segments, colours and width
    budget; for the same input its output matched the script's exactly.
  - What changed from the script:
    - Model text (name, label, description) loses control characters, so it can't add
      escapes or line breaks.
    - An unnamed agent shows its type (the script showed `task`), and `waiting` gets ◐.
    - Elapsed time stops when the agent ends.
    - A 5 s `$.clock.every` redraw replaces the setting's 5 s command tick, so elapsed
      time keeps moving during long tool calls.
  - How it loads: a skills-directory plugin. `config_install` links
    `~/.claude/skills/subagent-rows` to the repo folder, and `create_initial_dirs` now
    makes `~/.claude/skills`. That works in every profile with no settings key and no
    absolute path in the tracked personal file. A linked folder is found:
    `claude plugin list` shows `subagent-rows@skills-dir`. Ruled out:
    `CLAUDE_CODE_PLUGIN_DIRS` in each profile's `env` (it works, `~` allowed, but needs
    five entries) and a `directory` marketplace (needs an absolute path).
  - The `subagentStatusLine` key is removed by hand from all five settings files and
    from `settings_key_order`. `subagent-statusline.sh` and its `~/.claude` link are
    deleted.
  - Tests:
    - `claude plugin validate` passes and type-checks.
    - `claude plugin test`: 15 tests cover the formatter, the end clock, an engine mount
      on `terminal` and `vscode`, and the 5 s redraw on a mocked clock. They pass, also
      with the Bedrock and Platform env. oxlint passes.
    - Live in tmux on `personal`: no deprecation notice, and the debug log shows
      `hooks module subagent-rows@skills-dir loaded`. Two background agents were drawn
      by the mod (`● Explore 4s 2% +23k opus-5-5 Find retry policy`). Elapsed time moved
      while the token count stayed flat, `waiting` showed as ◐, and no hook was skipped.
    - Finished rows left the panel at once, so ✓, ✗, ⊘ and the stopped clock are
      covered by the tests only.
  - To change it, edit the repo folder; sessions hot-reload skills-directory mods. Run
    `claude plugin test .config/claude/mods/subagent-rows` before committing.
- `"autoCompactWindow": 1000000` is now top-level in every profile and the example, and
  the `claude_switch` baseline re-asserts it.
  - Why: 2.1.334 moved 1M models to `auto`, about 400K (compaction near 367K), on cloud
    providers and with telemetry off. Sessions here reach 500–600K.
  - Top-level rather than per-model, so model versions released later get it; Claude
    Code caps it at each model's window.
  - Personal's per-model entries were dropped as redundant. They came from answering
    Keep to the one-time 400K prompt on 2026-12-02.
  - Checked live: `/autocompact` reports `1m tokens (from settings)`. A size saved
    later with `/autocompact` or the `/config` row goes under `modelSettings` and wins
    for that model.
  - Checked with a scratch `HOME` and `DOTFRIEDRICE_PATH`: every mode leaves the
    migrated `.local` files byte-identical, and a fresh bootstrap of `bedrock` and
    `platform` reproduces them. An unmigrated file keeps its `subagentStatusLine`.
- `statusline.sh`: since 2.1.336, `used_percentage` counts against the auto-compact
  window, as `/context` does.
  - No input field names the window, so the script recovers it from the rounding. In
    the binary, the percentage is a `Math.round` integer clamped to 0–100.
  - The label reads `400k/1m` when the window is smaller than the model's, `~400k/1m`
    below 10% where the bounds are too wide, and `1m` as before otherwise.
  - The bar thresholds are unchanged: red at 90% comes before compaction on any window.
    Before the first response no label shows, where it used to show a wrong `200k`.
  - Tested with mock input for 1M, auto 400K, 500K, 600K, 250K, a 200K model and a
    clamped 100%. shellcheck and shfmt pass.
- Settings key order in the 2.1.336 binary: unchanged. The `claude_switch` comment now
  says 2.1.336.

Checked and left as they are:

- Explore (correction): the built-in Explore has run on the main session's model
  since 2.1.198 (sub-agents.md). Here that is Opus 5.5, confirmed live
  (`opus-5-5` in its row). The notes in the 2.1.285 and 2.1.317 sections are
  corrected. It stays on Opus by choice. A user agent named `Explore` with
  `model: haiku` would override the built-in.
- Code Mode (experimental) is available on Bedrock, Agent Platform, Foundry and Claude
  Platform on AWS since 2.1.331, and with feature flags or telemetry off since 2.1.329.
  - Not on by default in any profile. To try it, start a session from the shell with
    `CLAUDE_CODE_EXPERIMENTAL_CODE_MODE=1 claude`. Claude Code ignores that variable in
    project settings.
  - Requirements met: v2.1.323 or later (v2.1.331 for cloud providers), the Opus,
    Sonnet and Haiku 5.5 and Fable 5.2 pins (the bedrock-app ARNs map to them), an
    interactive terminal, and the native build.
  - Limits:
    - A Code Mode session resumes only with Code Mode on.
    - One run on the subscription can't be resumed on Bedrock.
    - Scripts stop after 10 minutes.
    - No Remote Control, Chrome or computer use.
    - Auto mode reviews the code, not each call.
  - Every release from 2.1.328 to 2.1.336 fixed Code Mode bugs. Community reports
    (unverified) claim 17–37% fewer input tokens, with some tasks slower.
- `CLAUDE_STREAM_IDLE_TIMEOUT_MS=600000` now also lengthens the 5-minute connection
  limit on cloud providers (fixed in 2.1.328). Kept.
- `awaySummaryEnabled` and `promptSuggestionEnabled` stay at their defaults. A prompt
  suggestion is mostly cache reads, and the recap is small.
- New opt-in knobs stay unset: `CLAUDE_CODE_WEBFETCH_SILENCE_MS` and
  `BASH_DEFAULT_BACKGROUND_TIMEOUT_MS` (2.1.336, the latter SDK and cloud only),
  `CLAUDE_CODE_RETRY_WATCHDOG_MAX_SUBAGENT_MODEL_LIMIT_WAIT_MS` (2.1.336),
  `CLAUDE_CODE_DISABLE_REPLAYED_THINKING_PROBE` (2.1.334),
  `CLAUDE_CODE_STOP_HOOK_BLOCK_CAP` (2.1.333), `CLAUDE_CODE_DISABLE_RESPONSE_COMPRESSION`
  (2.1.331), `CLAUDE_CODE_FULL_SIGN_IN_LINK` (2.1.330),
  `CLAUDE_CODE_DISABLE_DEFERRED_TOOL_RESUME` (2.1.328).
- Not relevant here:
  - Enterprise Admin Console items (2.1.330–2.1.336) and the managed-only
    `allowedAdminConsoleOrgUUIDs`, `disableWindowsBashCommandSplit` and `modelPricing`
    cache keys.
  - Managed `extraKnownMarketplaces` auto-updating from 2026-11-30.
  - Aliases: `sonnet` on Bedrock stays Sonnet 4.5 (2.1.332), and here it is pinned. The
    Mantle `sonnet` fix.
  - `deniedMcpServers` name entries now hide only the named connector (2.1.330). The
    entries here name plugin servers.
  - The `aws login` awsAuthRefresh fix (2.1.333). The profiles use `aws sso login`.
  - The Bedrock small fast model region change (2.1.335).
  - easel charts (personal only; turn off in `/config`), and spinner tips and verbs
    moving into built-in plugins (`/plugin`).

## 2.1.320 to 2.1.327

The changelog has no 2.1.320 or 2.1.324 entries. No setting is retired or required.

Applied:

- Fable 5.2 (2.1.321) is now the Fable pin in every provider mode. `models.json` has a
  new rank-1 Fable row, with Fable 5.1 and 5 moved down one rank. That row gives
  `global.anthropic.claude-fable-5-2` and the Terraform profile `map-fable-5-2`
  (`ibaln8b3as7d`, created 2026-11-18, backed by the global and us-west-2 foundation
  model ARNs). Platform mode hard-codes `claude-fable-5-2`. Checked live on 2026-11-18:
  us-west-2 has both `global.` and `us.` system profiles, all ACTIVE. In the binary
  catalog it is `native_1m`, `fallback_3p` is Fable 5.1, and it is priced at $8/$40
  per Mtok, below Fable 5.1's $10/$50. The personal profile needs nothing: 2.1.321 moved
  saved Fable 5.1 picks to `fable`.
- The `.local` files were regenerated with `claude_switch` under a scratch `HOME`, so the
  live `~/.claude/settings.json` symlink stayed on `personal`. The diffs touch only the
  Fable pin, its description and name, and the new `modelOverrides` entry. No model was
  invoked; not smoke-tested yet.
- The settings key order note in `claude_switch` now says unchanged through 2.1.327.

Checked and left as they are:

- `subagentStatusLine`: the 2.1.323 changelog says the setting was removed, but the
  2.1.327 binary still runs it and shows "subagentStatusLine is deprecated in favor of
  mods and will stop working in a future release". The schema says "Deprecated: still
  works". Issue anthropics/claude-code#109446 describes the removal as a mistake and
  promises a grace period. No removal date has been given. The replacement is a mod that
  hooks `ui.render` for the `AgentRow` component and returns a `body` string (ANSI is
  rendered) or `isHidden`. `AgentRow` is marked `@internal` in the binary and is missing
  from the mods docs' render-site table. Its props cover every field
  `subagent-statusline.sh` reads (status, name, `type`, label, `startTime`,
  `tokenCount`/`contextWindowSize`, `tokenSamples`, effort, model), and also give cost
  and usage. The key and script are kept until `AgentRow` is documented or removal is
  announced; then the plan is to write a small mod (the `plugin-authoring` skill can turn
  the jq script into one) and drop the key from every profile, the example and
  `settings_key_order`. The mods API had breaking changes in 2.1.323. Context7's Claude
  Code docs still describe the old key.
- The main `statusLine` is not deprecated, and no release added new input fields.
  2.1.326 fixed it keeping its old width after a resize, `/cd` or `/rename`.
- Unrecognized model IDs now get a 1M window, not 200K (2.1.323). Every pin is recognized,
  ARNs through `modelOverrides`.
- The auto mode notice now says the billed classifier fallback is going away (2.1.327).
  Covered in 2.1.319.
- New opt-in knobs stay unset: `CLAUDE_CODE_DISABLE_AGENT_PROGRESS_SUMMARIES` (2.1.323;
  the subagent status line shows those summaries as `label`, and since 2.1.327 Bedrock
  writes them from short notes), `CLAUDE_CODE_DISABLE_SHELL_HEAD_START` (2.1.327),
  `sandbox.autoAllowBashIfSandboxed` (2.1.325; no profile uses the sandbox).
- `attributionProject` (2.1.327) is for Claude apps gateways only.
- `/tui classic` (2.1.327) is the new name for the non-fullscreen renderer;
  `"tui": "fullscreen"` is unaffected.
- `/status` lists broken agent, skill and command files and ignored permission settings
  (2.1.327), and which features `DO_NOT_TRACK` turns off (2.1.326). Not yet checked in
  each profile.

## 2.1.319

No new models; no setting is retired or required. Nothing changed in the profiles or
the status lines. The settings key order in the 2.1.319 binary is unchanged.

Checked and left as they are:

- Auto mode with telemetry or feature flags off (2.1.319): a call the server can't
  check is now asked about or denied, with no fallback to the built-in classifier.
  This affects the personal profile (`DO_NOT_TRACK=1` on a subscription) and probably
  `platform`. The changelog lists only Bedrock, Vertex and Foundry as unchanged, and
  the permission-modes docs still describe the old fallback. `CLAUDE_CODE_AUTO_MODE_SERVER`
  stays unset, because `0` would send every call to the local classifier, not just
  the unchecked ones. Set it only if prompts or "no safety verdict" denials pile up.
- MCP tasks now work without feature-flag fetching (2.1.319): a server that runs a
  tool call as a task is moved to the background right away. `CLAUDE_CODE_DISABLE_MCP_TASKS`
  and `CLAUDE_CODE_DISABLE_MCP_TASK_BACKGROUND` stay unset. On 2026-11-08 aws-mcp
  failed with `-32602 Invalid request parameters` whether or not
  `CLAUDE_CODE_DISABLE_MCP_TASKS=1` was set. A raw `initialize` against the proxy
  showed the cause: an expired AWS SSO token (`TokenRetrievalError`) that the proxy
  reports as -32602. It was not a Claude Code regression.
- `permissions.denyInsteadOfPrompting` (2.1.319) stays unset. It suits unattended
  runs, and it also blocks the acknowledgement for billed classifier fallback.
- `CLAUDE_CODE_DISABLE_FEATURE_FLAGS` (2.1.319) is redundant here, because
  `DO_NOT_TRACK=1` already stops feature-flag fetching.
- A self-paced `/loop` now ends when a turn finishes without rescheduling (2.1.319).
  `CLAUDE_CODE_LOOP_KEEPALIVE` stays unset. No script here uses `/loop`.
- `CLAUDE_CODE_PROXY_RESOLVES_HOSTS` can no longer come from settings files where the
  host manages the network (2.1.319). No profile sets it.
- The legacy config-name warning (2.1.319): only `~/.claude.json` exists, with no
  `~/.claude/.config.json`.
- `claude -p` in auto mode now exits 1 when refused actions had no safety check
  (2.1.319). No script here runs `claude -p`.

## 2.1.297 to 2.1.318

No new models; no setting is retired or required. Nothing changed in the profiles.

Applied in the status lines:

- `statusline.sh` reads `prompt_cache.expires_at` and shows the time left before the
  cache goes cold (`◷40m`), yellow in the last fifth of the TTL. It trusts
  `expires_at` over `warm`, so an idle refresh turns `cold` without a new response.
  That is when idle compaction runs and the next message re-caches everything.
- It also reads `prompt_cache.recache_tokens_if_cold` and shows it as `⇡340k`, red
  when cold and yellow when expiring, hidden otherwise. Misses moved after these and
  keep the cache color.
- One `printf '%(%s)T'` clock read (`NOW`) replaces `date +%s` in the git cache check.
- `subagent-statusline.sh` shows `killed` (documented status) as a dim `⊘`, so a task
  you stopped no longer looks like the unknown-state `◦`.
- The `[1m]` stripping is gone from both scripts (dead since 2.1.311).
- Checked with mock input for warm, expiring, expired-while-idle, cold, a 5m TTL, a
  null recache count, no `prompt_cache` yet, a profile ARN and subagent rows.
  shellcheck passes.

Checked and left as they are:

- Settings key order in the 2.1.318 binary: every key `claude_switch` owns keeps its
  relative order. The new `idleCompaction` (2.1.299) sorts after `theme`.
- Shorter system prompt for unrecognized names such as profile ARNs (2.1.312): no
  effect. Opus/Sonnet/Haiku 5.5 and Fable already get the shorter prompt (env-vars,
  `CLAUDE_CODE_SIMPLE_SYSTEM_PROMPT`), and every pin is one of them.
- Refusal fallback (2.1.314, 2.1.318): the docs still say a Sonnet or Opus pin that
  names the model that refused leaves the refusal standing, so the 2.1.284 conclusion
  holds. 2.1.318: under "Ask each time" a subagent's flagged request now fails instead
  of switching.
- Idle compaction (2.1.299; Bedrock/1h cache and telemetry-off subscribers since
  2.1.314) is now live in every profile. Default `true` kept. It summarizes a 200K+
  conversation idle ~54 min before the 1h cache expires; the summary replaces the
  conversation only if the cache has gone cold by the next message. Off:
  `idleCompaction: false` or `/config`.
- Subagents on another model (2.1.317) use that model's `modelSettings` effort or its
  default, not the session's. Haiku 5.5 background work runs at `medium`, as intended
  in 2.1.293. `CLAUDE_CODE_SUBAGENT_EFFORT` (2.1.316) stays unset. (Corrected
  2026-12-04: this said Explore runs on Haiku 5.5. The built-in Explore has run on the
  main session's model since 2.1.198, so here it is Opus 5.5 at the session's effort.)
- `claude -p` with no permission mode starts in `default` on third-party providers
  or with telemetry off (2.1.302). Interactive sessions still start in auto. No
  script in this repo runs `claude -p`; pass `--permission-mode auto` if one does.
- `API_TIMEOUT_MS` is documented as the time to receive response headers (and the
  whole budget of a non-streaming attempt), not a total-request ceiling. 1800000
  kept; the default 600000 would also do. `0` (no limit) since 2.1.305.
- Bedrock and Mantle fetch the signed model catalog from downloads.claude.ai (2.1.311).
  `CLAUDE_CODE_MODEL_CATALOG=off` stays unset, so new models are recognized without
  an upgrade.
- Monitor tool and plugin monitors (2.1.310) and `/auto-mode-setup` (2.1.304) now work
  on Bedrock and with `DO_NOT_TRACK=1`.
- `/advisor` on Claude Platform on AWS (2.1.300): the advisor and platform docs still
  say it is unavailable there. Untested.
- `CLAUDE_CODE_AUTO_COMPACT_WINDOW` accepts `k`/`M` suffixes since 2.1.304.
- `deniedMcpServers` URL entries also block matching Anthropic-provided servers
  (2.1.318). The entries here use `serverName`, unaffected.
- MCP allow rules: `mcp__a` no longer covers `a__b` (2.1.299). No profile has MCP
  permission rules.
- Transcripts record each request's system prompt and tools (2.1.300). With
  `cleanupPeriodDays: 90`, `~/.claude/projects` was 753M on 2026-11-06.
- New opt-in knobs stay unset: `CLAUDE_CODE_DISABLE_ULTRATHINK`,
  `CLAUDE_CODE_DISABLE_FILE_MENTIONS`, `CLAUDE_CODE_IDLE_COMPACT_MIN_TOKENS`,
  `CLAUDE_CODE_AUTO_MODE_MODEL`, `CLAUDE_CODE_WARN_DISK_FREE_GIB`,
  `permissions.blockWritesOutsideWorkingDirectories` (2.1.314; it would block edits to
  `~/.claude` and dotfiles outside the project).
- `modelPricing` is managed-only.
- Opus 4.8 fast mode is deprecated (2.1.316) and removed on 2026-11-30. Not used here.

## 2.1.294 to 2.1.296

Removed, each confirmed in the 2.1.296 binary as well as the docs:

- `MCP_PROTOCOL_NEGOTIATION=auto`, from every profile. 2.1.292 (stdio) and 2.1.295
  (claude.ai connectors) made the unset value probe every server type that `auto` probes.
  In the binary, an explicit `auto` differs only by skipping Anthropic's per-server
  negotiation denylist.
- `API_FORCE_IDLE_TIMEOUT=0`, from both Bedrock profiles and the example. With
  `CLAUDE_ENABLE_BYTE_WATCHDOG_BEDROCK=1`, the byte watchdog replaces the 5-minute body
  idle timeout on Bedrock (network-config, "Streaming idle watchdogs"; `hasBodyIdleWatchdog`
  in the binary).
- The `[1m]` suffix on the Opus pin, and the `longContext` column with the code that
  appended it. Since 2.1.287 Opus 4.7+, Sonnet 5+, Haiku 5.5 and Fable are natively 1M on
  Bedrock, an application profile ARN included when `modelOverrides` maps it. In the
  binary, the suffix only adds the `context-1m-2025-08-07` beta header. Only Opus 4.6 and
  Sonnet 4.6 still need it, and neither is a pin. `--no-long-context` is now
  `CLAUDE_CODE_DISABLE_1M_CONTEXT` alone.
- `permissions.defaultMode: "auto"`. Auto has been the built-in starting mode in the
  terminal and VS Code since 2.1.283, and for `-p` without feature flags since 2.1.285.
- `"autoUpdate": true` on `anthropic-agent-skills`. It is an official marketplace name, so
  auto-update is on by default.

Changed in `claude_switch`:

- Every migration `del()` is gone (platform keys in bedrock mode; Bedrock keys,
  `modelOverrides` and `ANTHROPIC_BETAS` in platform mode). The toggles stay
  (`--mantle`, `--no-long-context`), and so does the rebuild of the
  `ANTHROPIC_DEFAULT_*` keys from `models.json`.
- `CLAUDE_ENABLE_BYTE_WATCHDOG_BEDROCK` moved out of `settings_cloud.json.example` and
  is set by the bedrock updater, so the example is provider-neutral. Verified: a fresh
  bootstrap of each mode produces files identical to the edited `.local` files.
- The settings key order in the 2.1.296 binary is the same as in 2.1.280.

Fixed in `subagent-statusline.sh`: `label` repeats `description` when there is no
progress summary, so it is now skipped in that case. The `startTime` (epoch ms) and
`tokenSamples` comments follow the now-documented shapes.

Checked and left as they are:

- `modelOverrides` stays in both Bedrock modes. In `bedrock-app` it is how Claude Code
  identifies an ARN as a model (1M window, refusal fallback), and how `fallbackModel`
  and the older versions stay on MAP-attributed profiles. In `bedrock` it pins
  explicit `global.*` routing. Without it, Claude Code prefers `us.` in us-west-2, and
  `ANTHROPIC_BEDROCK_REGION_PREFIX=global` is the alternative. Checked live: all 12
  `global.*` and all 12 `map-*` profiles are ACTIVE in us-west-2.
- `AWS_DEFAULT_REGION` stays. boto3 reads only `AWS_DEFAULT_REGION` (the CLI v2 and Claude
  Code read `AWS_REGION` first), so Python tools Claude runs need it.
- `modelSettings` `high` for Opus 5.5 and Sonnet 5.5 stays. The catalog default is
  still `medium`.
- `promptCacheTtl: "1h"`: cloud providers default to 5m. The personal profile needs
  none, since subscriptions get 1h within plan usage.
- New opt-in knobs stay unset: `CLAUDE_CODE_OVERLOADED_RETRY_MAX_DELAY_MS`,
  `CLAUDE_CODE_WORKFLOW_SUBAGENT_MODEL` (2.1.296), `CLAUDE_CODE_RETRY_WATCHDOG_MAX_WAIT_MS`
  (2.1.295).
- The MCP description cap default rose to 4096 (2.1.296). The terraform server
  instructions (4295 chars) lose only their last ~200 characters.
- The status line needs no change. Every field it reads is documented. 2.1.296 fixed
  Sonnet 5.5 cache-read pricing in the cost field.

## 2.1.285 to 2.1.293

Applied:

- Haiku 5.5 (2.1.293) is now the Haiku pin in every provider mode. `models.json` has a new
  rank-1 Haiku row, with Haiku 4.5 moved to rank 2. That row gives
  `global.anthropic.claude-haiku-5-5` and the Terraform profile `map-haiku-5-5`, which
  already existed. Platform mode hard-codes `claude-haiku-5-5`. Checked live on 2026-10-07:
  us-west-2 has both `global.` and `us.` system profiles. In the binary catalog it is
  `native_1m` with no `supports_1m_suffix`, so `longContext` is false. It defaults to
  `medium` effort and always uses adaptive thinking. Its Bedrock `fallback_3p` is Haiku 4.5.
  Smoke-tested in `bedrock` and `platform` modes. `bedrock-app` mode still gets the
  `application-inference-profile/*` 403 from the permission set.
- The `models.json` `longContext` comment and the `--no-long-context` help now list
  Haiku 5.5 and Fable as natively 1M. 2.1.287 moved Opus 4.7+ and Fable to a native 1M
  window on Bedrock. The catalog now marks Opus 4.7+ as `native_1m` and still marks them
  `supports_1m_suffix`, so their `[1m]` pin stays. The docs still say to add the suffix
  to enable 1M on a pinned model.
- `subagent-statusline.sh` shows the new `agentType` (2.1.293) in cyan brackets after the
  name. It skips the field when it is absent, when it is `general-purpose`, or when it
  repeats the name.
- The settings key order in the 2.1.293 binary is the same as in 2.1.280.

Checked and left as they are:

- No `modelSettings["claude-haiku-5-5"].effortLevel`. Haiku runs background work, where
  the Claude Code default of `medium` is the better trade. Opus 5.5 and Sonnet 5.5 stay
  at `high`. (Corrected 2026-12-04: this also named the Explore subagent, which has run
  on the main session's model since 2.1.198.)
- `MCP_PROTOCOL_NEGOTIATION=auto` stays. 2.1.292 made stdio servers negotiate by default
  on every provider. The mcp docs still say claude.ai connector servers are probed in
  sessions without feature flags only with `auto`, and every profile has
  `DO_NOT_TRACK=1`.
- `CLAUDE_ENABLE_BYTE_WATCHDOG_BEDROCK` and `API_FORCE_IDLE_TIMEOUT=0` are unchanged. The
  watchdog is still off by default on Bedrock. 2.1.290 fixed computer sleep being treated
  as a stalled stream on Bedrock.
- Since 2.1.288 the client-side auto mode classifier ignores a Sonnet 5.5 or Opus 5.5
  `ANTHROPIC_DEFAULT_SONNET_MODEL` pin and uses Sonnet 5 instead. This does not apply
  here, because Bedrock and Platform use the server-side classifier.
- New opt-in knobs stay unset: `CLAUDE_CODE_OVERLOADED_RETRY_BASE_DELAY_MS` (2.1.292),
  `CLAUDE_CODE_DISABLE_STRUCTURED_OUTPUTS` (2.1.288, only for `--mantle` if session titles
  fail), `CLAUDE_CODE_DISABLE_WEB_FETCH`, `CLAUDE_CODE_NONSTREAMING_TIMEOUT_RETRIES` and
  `CLAUDE_CODE_SKIP_MODEL_ACCESS_MEMORY` (2.1.285), `CLAUDE_CODE_DISABLE_AUTH_REFRESH_LOCK`
  (2.1.286) and `CLAUDE_CODE_WEB_SEARCH_REFILLS_PER_HOUR` (2.1.290).
  `modelSettings.<model>.autoCompactWindow` (2.1.288) also stays unset.
- `allowedProviders` (2.1.285) is a managed-only setting.
- You should know (2.1.287) needs first-party telemetry, so it is unavailable with
  `DO_NOT_TRACK=1`.
- `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` stays unset. 2.1.290 added the startup
  connection warm-up to what it skips.
- The status line needs no change. Its fields are unchanged since 2.1.284.

## 2.1.282 to 2.1.284

Applied:

- Sonnet 5.5 (2.1.284) is now the Sonnet pin in every provider mode. `models.json` has a
  new rank-1 Sonnet row, with Sonnet 5, 4.6 and 4.5 moved down one rank. That row gives
  `global.anthropic.claude-sonnet-5-5` and the Terraform profile `map-sonnet-5-5`.
  Platform mode hard-codes `claude-sonnet-5-5`. Checked live on 2026-09-29: us-west-2 has
  only the `global.` system profile for Sonnet 5.5, with no `us.` or `eu.` profile. The
  binary catalog marks it `native_1m_3p.bedrock`, so `longContext` is false and it has no
  `[1m]` suffix, the same as Sonnet 5. The docs cover native 1M for Sonnet 5 only on
  Bedrock. Smoke-tested in `bedrock` mode. In `bedrock-app` mode it gets a 403 because the
  permission set does not allow `application-inference-profile/*` yet.
- The second `fallbackModel` entry is now `claude-sonnet-5-5`. It comes from the Sonnet
  rank-1 row, or is hard-coded in platform mode.
- `modelSettings["claude-sonnet-5-5"].effortLevel = "high"` is in the baseline and in every
  profile. Claude Code defaults Sonnet 5.5 to `medium` (catalog `default_effort`), while
  the API default is `high`.
- The settings key order in the 2.1.284 binary is the same as in 2.1.280.

Checked and left as they are:

- Safety-flag fallback on Bedrock does not reach Sonnet 5 from Sonnet 5.5. The binary maps
  a Sonnet 5.5 `cyber` flag to `claude-sonnet-5`. It resolves that target through
  `ANTHROPIC_DEFAULT_SONNET_MODEL`, which is Sonnet 5.5, the model that refused, so the
  refusal stands. The Opus 5.5 pin already works this way for `cyber` (target Opus 4.8).
  Accepted: pinning the older model to keep the fallback would demote the alias.
- The status line needs no change. Every field it reads is still documented. The only new
  input is `rate_limits.spend_limit.{used_usd,limit_usd,period}` (2.1.284). It is present
  only behind a Claude apps gateway, which no profile uses. The `statusLine` options are
  unchanged: `padding`, `refreshInterval` and `hideVimModeIndicator`.
- `permissions.defaultMode: "auto"` stays explicit, although 2.1.284 now starts in auto mode
  when it is unset.
- `maxProseWidth` (2.1.282) stays unset. `availableModelsMatch` and `deniedModels`
  (2.1.283) are managed-only settings.

## 2.1.277 to 2.1.281

Applied:

- `taskOutputMaxChars` removed from every profile and from the `claude_switch` baseline.
  It has been a no-op since 2.1.277, when the TaskOutput tool was removed; the binary
  schema describes it as "Deprecated: no longer has any effect".
- `attribution` switched to the `false` shorthand (2.1.281) in every profile. The binary
  expands it to `{commit: "", pr: "", sessionUrl: false}`. Older CLI versions skip a
  settings file that holds it, which does not matter here: every machine installs Claude
  Code through mise with `claude = "latest"`.
- The settings key order in the 2.1.281 binary is the same as in 2.1.280.

Checked and left as they are:

- `MCP_PROTOCOL_NEGOTIATION=auto` is still needed. Without it, only HTTP servers are
  probed. stdio servers (terraform, the aws-mcp proxy) are probed only with `auto`.
- Auto mode on Bedrock and Claude Platform on AWS has used the server-side classifier
  by default since 2.1.278, so it adds no classifier token cost. `CLAUDE_CODE_AUTO_MODE_SERVER`
  stays unset. `/status` shows this in its "Auto mode server" row.
- Commit 56f8396 (2026-09-23) already covers Opus 5.5 and the per-model effort change (2.1.280).
- `CLAUDE_CODE_MAX_MCP_DESCRIPTION_LENGTH` (2.1.280, default 2048) stays unset. Measured
  on 2026-09-24: only terraform's server instructions (4295 chars) are truncated, and the
  lost half covers HCP Terraform/TFE workspace, run and variable tools, which are not
  exposed without a TFE token. The only tool description over the cap is aws-mcp
  `read_documentation` (2118 chars), which loses the end of its error-code list.
  Atlassian, Bitbucket and context7 are all under the cap. If HCP Terraform is ever
  enabled, set it to about 4500.
