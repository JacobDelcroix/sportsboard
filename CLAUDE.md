# SportsBoard

Public, MIT-licensed npm package: `@jacobdelcroix/sportsboard`. TypeScript, Konva and native web components, with no framework.

Code, comments, public API names, documentation and changelog are written in English.

Read [CONTRIBUTING.md](CONTRIBUTING.md) for the project structure, adding a language and the release checklist, and `docs/` for the public API.

## Commands

| Need | Command |
|---|---|
| Playground on http://localhost:5174 | `npm run dev` |
| Types only | `npm run typecheck` |
| Tests | `npm test` |
| Everything, before calling a change done | `npm run check` |

## Rules

- Run `git fetch` first and check that the clone is up to date with `origin/main`.
- Follow semantic versioning. Entry points in `exports` and the JSON document schema are public API: applications store these documents, so older ones must keep loading.
- Any new entry point goes in `exports` in `package.json`.
- Keep it generic: nothing specific to one application. Sport-specific code stays in `src/sports/{sport}`.
- An interaction change must work for basketball and football, half and full surfaces, editor and viewer, English and French.
- A new label goes in every `locales/*.json` file, with the same keys.
- User-visible changes go under `[Unreleased]` in `CHANGELOG.md`; public API changes also go in the README or `docs/`.
- `dist/` is generated: never edit it.
- Never run `npm publish`, tag or bump the version unless asked.
