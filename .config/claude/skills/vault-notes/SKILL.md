---
name: vault-notes
description: Write, update or consult notes in the user's Obsidian vault. A runbook holds a procedure that a human runs by hand (cloud CLI changes, state moves, imports, one-off migrations, release rollouts), a doc explains how the user's own machine and tools are set up, and the daily note is the day's log. Use whenever commands are handed to the user to run themselves, whenever a note in that vault is created, appended to, split or moved, and before answering or changing how a tool on the user's machine is set up, because a doc there may already hold its settings and traps.
when_to_use: The user asks for a runbook, step-by-step commands, a rollout or migration plan they will execute, asks to log something in today's daily note, asks for documentation of their own workstation or tool setup, or asks how an MCP server, a CLI or another tool on their machine is configured.
---

# Vault notes

The vault is `~/Documents/Obsidian/vault`, a local git repository with no remote. It holds both
work and personal material, in four kinds of note and nothing else:

| Folder | Holds | Written by |
|---|---|---|
| `Runbooks/<area>/` | Commands for an operation a human runs, with expected output and rollback. The area is a customer, a programme or a personal topic such as `workstation` | Claude on request, edited by the user |
| `Docs/<area>/` | Explanation of how the user's own machine and tools are set up (an MCP server, a CLI's config, SSH): what each setting does, the traps, the sources. The only home of that text; a repository's `docs/` keeps what sits next to its code | Claude on request, edited by the user |
| `Daily/` | The day's log, `YYYY-MM-DD.md` | The user, or Claude appending a line when asked (`obsidian daily:append content=...`) |
| `Notes/` | The user's personal notes | The user. Do not open them unless asked |

## Which home a document gets

A request for documentation goes to `Docs/` only when the subject is the user's own machine or
tools. A programme, a module design, an architecture or anything a colleague needs belongs in the
repository's own `docs/` folder, under that repository's rules, and is never copied into the vault.
Before a new doc is written, propose its home with the reason and wait for the user's answer, also
when the choice looks obvious. A runbook and the daily note have fixed homes and need no question.

## Before answering how a tool is set up

List `Docs/` and read the doc that names the tool before explaining or changing how a tool on the
user's machine is configured. The doc may hold a trap that cost a session to find. Read its check
line first (see "Shape of a doc"): when the tool has had a release since that date, say so and
check the settings against the current release before relying on them.

## Where the status of a task lives

A task's status lives in exactly one file. For an operation a human runs, that file is its runbook,
through the `status` property. A memory about the task points at the runbook and holds no status of
its own. A design or programme that a repository documents keeps its status in that repository, and
the runbook links to it.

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

A doc carries two, `type: doc` and `updated`, and no status: it describes a setup, not an operation
in flight. A doc and the runbook that carries out its steps link to each other with wikilinks and
have different file names (`Some tool` and `Register some tool`), because Obsidian resolves a link
by file name. The doc holds the explanation, the runbook the commands; neither copies the other.

## Every note

- No credentials, ever: a secret is referenced by where it is stored. This matters most in a doc,
  where the config being described is where a token or key sits, and sessions read `Docs/` without
  a prompt. A value in an example is a placeholder inside a code span or a code block.
- No clipped web pages: a source is a link.
- New notes are in English. An existing note in another language stays as it is until it is next
  changed, and is translated then, with every command block compared before and after so no command
  changes.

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

## Shape of a doc

- One tool or one setup per note, named after it (`Some tool`).
- The first paragraph carries the check line: what the doc was checked against and when, such as
  "Checked on 2026-01-31 against `some-tool` 1.2.3 and its README". `updated` records the last
  edit, the check line the last time the content was compared with its sources. Move the date
  whenever the doc is checked again, also when nothing else changes.
- Then what each setting does and why, the traps with the error text that identifies each, and the
  sources as links at the end. Every claim about the tool comes from a source read for this doc,
  not from recall.
- Commands that change something go in the runbook, and the doc links to it.
- A memory about the same setup is a pointer to the doc, and does not repeat its traps.

## Size

A note stays under about 40 KB, appends included: when the next part would take a note past that,
start a new note instead. A runbook that is split keeps its file name as the index, with
`type: runbook` and the status, and gets one part note per wave or per account:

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

A doc that outgrows the limit is split by topic into separate docs that link to each other. Each
is a full doc with its own check line; there is no index and no part type.

## Writing and moving files

- Write runbooks and docs straight to the file with the file tools. `obsidian create content=`
  turns `\n` and `\t` into a newline and a tab, which breaks the backslashes in command blocks.
- Move or rename a note with `obsidian move` or `obsidian rename`, never `mv`, so links follow.
  They follow only while the vault's "Automatically update internal links" setting is on. The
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
