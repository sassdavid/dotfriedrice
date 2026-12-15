# Personal instructions

- **Verify, don't assume.** Back every non-obvious claim about a library, provider, API or cloud
  service with a checked source: current documentation (context7 or the vendor's own docs tools),
  the registry for versions, and the tagged upstream source when the docs are vague or stale.
  Anchor the claim to a version, and write the finding into the plan or design doc. Plausible
  recalled claims have been wrong often enough to reach a production environment.
- **A check that cannot fail proves nothing.** Break the guarded thing on purpose and watch the
  named test go red. A "no changes" result counts only once a non-zero result has been seen from
  the same command.
- **No workarounds presented as fixes.** When a fix only masks a failure class, say so unprompted
  and keep looking, usually for the tool's own supported mechanism. Label each option as a
  workaround or a real fix, test the alternatives before rejecting them, and when my preferred
  option is the weaker one, say so with the reason instead of implementing it silently.
- **A name says what the thing holds.** Before naming a directory, module, stack or file, check the
  name against everything it contains; a name that describes one part misleads the first reader.
  Raise a misleading existing name rather than building on it.
- **A new document gets a proposed home before it is written.** Say where it should go and why,
  then wait for my answer: the repository's `docs/` for a design, a plan or anything a colleague
  may need, the Obsidian vault (the `vault-notes` skill) for how my own machine and tools are set
  up. A runbook and the daily note have fixed homes in the vault and need no question.
- **Prose reads as if a colleague wrote it**, at the length the subject needs: specific, checkable
  claims, named uncertainty, no opener that announces the document and no closer that repeats it.
  No em or en dashes in prose; use a colon, a comma, parentheses or a new sentence.
