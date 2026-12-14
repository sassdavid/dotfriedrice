---
name: vault-runbook
description: Write or update a runbook note in the user's Obsidian vault for a procedure that a human runs by hand (cloud CLI changes, state moves, imports, one-off migrations, release rollouts). Use whenever commands are handed to the user to run themselves, and whenever a runbook, the daily note or another note in that vault is created, appended to, split or moved.
when_to_use: The user asks for a runbook, step-by-step commands, a rollout or migration plan they will execute, or asks to log something in today's daily note.
---

# Vault runbooks

The vault is `~/Documents/Obsidian/vault`, a local git repository with no remote. It holds both
work and personal material, in three kinds of note and nothing else:

| Folder | Holds | Written by |
|---|---|---|
| `Runbooks/<area>/` | Commands for an operation a human runs, with expected output and rollback. The area is a customer, a programme or a personal topic such as `workstation` | Claude on request, edited by the user |
| `Daily/` | The day's log, `YYYY-MM-DD.md` | The user, or Claude appending a line when asked (`obsidian daily:append content=...`) |
| `Notes/` | The user's personal notes | The user. Do not open them unless asked |

## Where the status of a task lives

A task's status lives in exactly one file. For an operation a human runs, that file is its runbook,
through the `status` property. A memory about the task points at the runbook and holds no status of its
own. A design or programme that a repository documents keeps its status in that repository, and the
runbook links to it.

## Properties

Every runbook starts with these five properties, ASCII only, so the `Runbooks.base` view can list it:

```yaml
---
type: runbook
status: draft        # draft | ready | running | done | superseded
ticket: ABC-123      # empty when there is none
repos: [some-repo, other-repo]
updated: 2026-01-31
---
```

Update `status` and `updated` whenever the note changes.

## Shape of a runbook

- One operation per note. Numbered steps, each a command block, its expected output, and how to roll
  it back. Prose only where a step needs a warning.
- Every mutation is run by the user, never by Claude. Read-only checks may be run to fill in expected
  output; say which ones were.
- The user's shell is zsh: no `mapfile`, no `$status` as a variable, no `$VAR:modifier` text that zsh
  would expand. Quote a `*` that must reach a command unexpanded.
- When the repository has task wrappers for a tool (mise tasks, make targets), the commands use the
  wrapper, not the raw tool, state operations included: the wrapper carries caching and settings that
  the raw command lacks. Check the wrapper's accepted subcommands before deciding it cannot express a
  step, and only then fall back to the raw tool, saying why.
- Link to the repository document that explains the design, as a plain path such as
  `some-repo/docs/topic/04-migration.md`. Do not copy the design into the note.
- No credentials, ever: a secret is referenced by where it is stored. No clipped web pages: a source
  is a link.
- New notes are in English. An existing note in another language stays as it is until it is next
  changed, and is translated then, with every command block compared before and after so no command
  changes.

## Size

A note stays under about 40 KB, appends included: when the next part would take a note past that,
start a new note instead. A note that is split keeps its file name as the index, with `type: runbook`
and the status, and gets one part note per wave or per account:

```yaml
---
type: runbook-part
runbook: "[[Index note name]]"
ticket: ABC-123
updated: 2026-01-31
---
```

A part carries no `status`; the index does. Each part links to the index and to the parts before and
after it, and the index keeps every section heading with a link under it.

## Writing and moving files

- Write runbooks straight to the file with the file tools. `obsidian create content=` turns `\n` and
  `\t` into a newline and a tab, which breaks the backslashes in command blocks.
- Move or rename a note with `obsidian move` or `obsidian rename`, never `mv`, so links follow. The
  destination folder must exist first (the CLI does not create it), and the CLI reads stdin, so give
  it `</dev/null` inside a loop.
- Never let an inline code span cross a line break when wrapping prose: start a new line before
  it instead. Obsidian's editor ends the span at the line break, and a placeholder such as
  `<new fingerprint>` left outside it is read as an unclosed HTML tag that turns the rest of the
  note into HTML. A placeholder in angle brackets belongs inside a code span or a code block.
- Internal links are wikilinks. Afterwards, `obsidian unresolved` lists nothing new.
- The CLI exits 0 even on failure: read its output for `Error:`.

## At the end of the session

If the session wrote to the vault, offer a commit there (`git -C ~/Documents/Obsidian/vault`),
with the list of changed notes, and commit only once the user agrees.
