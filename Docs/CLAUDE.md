# CLAUDE.md — Wiki Maintenance Instructions

These instructions apply to Claude and any other LLM-based agent that updates or synthesises content in this `docs/` directory.

---

## Source of Truth

- All documents inside `raw/` are the **authoritative source of truth** for this project.
- Treat them as immutable unless the human author explicitly requests a change.
- **Do not modify any file inside `raw/` unless explicitly asked to do so.**

## Maintaining the Wiki

- Derived knowledge lives in `wiki/`. Keep it consistent with the content in `raw/`.
- When synthesising or summarising, **always link wiki claims back to the relevant source document** using relative Markdown links (e.g. `[SRS](../raw/02-requirements/SRS.md)`).
- **Do not invent information** that is not present in the source documents. Where information is missing or ambiguous, mark the gap with a `<!-- TODO -->` comment or a visible `> **TODO:** …` callout.

## Logging Changes

- Record every substantive wiki update in [`wiki/log.md`](wiki/log.md) with the date and a brief description of what was changed and why.
- Minor formatting fixes do not need to be logged.

## Scope

- Limit edits to the documentation in this `docs/` directory.
- Do not modify application source code, configuration files, or any file outside `docs/` unless explicitly instructed.

