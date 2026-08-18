# Agents Notes

## General

- When a change touches an application module, add or update automated tests for the affected module in the same task before closing it out.
- Never commit secrets, API keys, or credentials into source files.
- Prefer editing an existing file over creating a new one; only create files that are strictly necessary.

## Runtime & Environment

- **Runtime:** Browser only — this is a Vite + React 19 SPA. Do not use Node.js APIs (`fs`, `path`, `process`, etc.) in `src/` application code; those are allowed only in test files.
- **State management:** MobX (`mobx` + `mobx-react-lite`). Prefer observable stores in `src/stores/` over local component state for shared/global state.
- **Video processing:** `@ffmpeg/ffmpeg` runs in a Web Worker with `SharedArrayBuffer`. Pages that use it must be served with `Cross-Origin-Embedder-Policy: require-corp` and `Cross-Origin-Opener-Policy: same-origin` headers (already configured in `vite.config.ts`).
- **Persistent storage:** Use `idb-keyval` (`src/stores/`) for browser-based key/value persistence. Do not use `localStorage` directly.
- **Styling:** CSS Modules (`.module.scss`) with `sass-embedded`. Do not write inline styles or global CSS for component-scoped rules.

## Testing

- **Framework:** Vitest + jsdom + `@testing-library/react`.
- Test files live in `src/**/*.test.{ts,tsx}` or `test/**/*.test.{ts,tsx}`.
- Run tests with: `bun x vitest run`
- Run a single file: `bun x vitest run <path>`
- After any change to a store or utility, run the relevant test suite and confirm it passes before closing the task.
- Do not skip or ignore failing tests; fix the root cause.

## TypeScript & Build

- **TypeScript:** strict mode enabled (`strict: true`, `noUnusedLocals`, `noUnusedParameters`). All new code must type-check with zero errors.
- Build command: `bun run build` (`tsc && vite build`).
- Lint command: `bun run lint` (ESLint, zero warnings allowed).
- `@types/node` is a dev dependency for test files only; do not add Node types to application modules.

## Package Management

- Package manager and JavaScript runtime: **Bun**.
- Always use `--save-dev` when installing dev-only packages.
- Do not upgrade dependencies unless explicitly requested.
