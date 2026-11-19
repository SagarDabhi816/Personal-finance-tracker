# AGENTS.md — Coding-Agent Instructions

These instructions apply to AI coding agents (e.g. GitHub Copilot, Cursor, Antigravity, Aider) working on this project.

> **Note:** These instructions are intentionally stored inside `docs/`. Do **not** create or duplicate agent-configuration files (`AGENTS.md`, `CLAUDE.md`, `.cursorrules`, etc.) at the project root.

---

## General Principles

1. **Preserve the existing application structure and code.**  
   Do not restructure, rename, or delete existing source files or directories without an explicit instruction to do so.

2. **Do not assume an undocumented technology stack or architecture.**  
   If the technology choices, framework versions, or architectural patterns are not stated in the documentation, ask the human before making assumptions.

3. **Consult documentation before making changes.**  
   Before modifying or adding features, read the relevant files in:
   - [`raw/02-requirements/`](raw/02-requirements/) — for feature scope and acceptance criteria.
   - [`raw/03-technical-design/`](raw/03-technical-design/) — for database schema, API contracts, and architecture constraints.
   - [`raw/01-project-foundation/`](raw/01-project-foundation/) — for project context and goals.

4. **Flag missing or conflicting information — do not silently resolve it.**  
   If requirements are ambiguous, incomplete, or contradict the existing code, surface the conflict and ask for clarification rather than picking one interpretation arbitrarily.

5. **Keep documentation edits within scope.**  
   When asked to update documentation, limit changes to the files and sections directly relevant to the request. Do not reorganise or rewrite unrelated documents.

6. **Do not install dependencies or initialise frameworks unprompted.**  
   Any change to `package.json`, `requirements.txt`, lock files, or similar dependency manifests must be explicitly requested.

