# PaceTasks

Follow `.cursor/rules/pacetasks.mdc` for architecture, invariants, and conventions.

## Quality Gate

AI agents must not:

- modify, delete, skip, or `.only` tests, or loosen assertions to make CI pass;
- alter `*_POLICY` / `*_LIMIT` constants or the 30-day Brain Dump purge rule
  without explicit user instruction;
- disable, skip, or add `continue-on-error` to CI checks in
  `.github/workflows/verify.yml` or `.github/workflows/mac.yml`.
