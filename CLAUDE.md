# PaceTasks

Read and follow `.cursor/rules/pacetasks.mdc` before changing this repo.
That file is the source of truth for architecture, invariants, and conventions.

After a writing pass, run the read-only verifier in `.claude/agents/verifier.md`
(`writer != verifier`). It never edits source files.

## Quality Gate

AI agents must not:

- modify, delete, skip, or `.only` tests, or loosen assertions to make CI pass;
- alter `*_POLICY` / `*_LIMIT` constants or the 30-day Brain Dump purge rule
  without explicit user instruction;
- disable, skip, or add `continue-on-error` to CI checks in
  `.github/workflows/verify.yml` or `.github/workflows/mac.yml`.
