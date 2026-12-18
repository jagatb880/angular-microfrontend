# Micro Frontend Interview Prep

Each answer references this project where relevant.

## 1. Fundamentals
**What is a micro frontend?** Splitting a web app into independently developed, built, tested and deployed vertical slices owned by teams, composed at runtime or build time.
**When to use?** Many teams, large codebases, independent release cadence, gradual migration. **When not?** Small team/app: the cost (infra, consistency, bundle size) outweighs the benefit.
**Benefits / drawbacks?** Autonomy, scalable teams, fault isolation, incremental upgrades vs duplication, UX inconsistency, operational complexity, harder debugging.
**Vertical vs horizontal split?** Vertical (by business domain, e.g. Orders, Analytics) is preferred; horizontal (header/footer owned separately) couples teams.

## 2. Integration approaches
| Approach | Pros | Cons |
|----------|------|------|
| Module Federation (webpack) | Mature, shared deps | Webpack-bound |
| Native Federation (used here) | Bundler-agnostic, ESM + import maps, works with esbuild | Newer ecosystem |
| iframes | Strong isolation | Poor UX, routing, a11y, sizing |
| Web Components | Framework-agnostic | Styling/SSR/state friction |
| single-spa | Multi-framework | Extra orchestration |
| Build-time npm packages | Simple | Not independently deployable |

**Why Native Federation?** Standards-based (import maps, ESM), no webpack dependency, fits the Angular esbuild builder.
**Host vs remote?** Host (shell) loads remotes via a manifest; remotes expose modules (`./routes`).
**Static vs dynamic federation?** Dynamic uses a runtime manifest so remote URLs change per environment without rebuilding the shell.

## 3. Shared dependencies and versioning
- Share Angular and RxJS as singletons; mismatched versions break DI.
- `sharedMappings: ['@mfe/shared']` makes the internal library a singleton across bundles.
- Use `strictVersion`/`requiredVersion`; coordinate Angular major upgrades (support a window with a compatibility matrix).
- Anti-pattern: a large shared lib that couples every team. Keep the kernel small (events, session, tokens).

## 4. Communication
**Options:** shared services, custom events/event bus, URL/route params, browser storage, BroadcastChannel, a global store.
**Production-grade rules (applied here):**
1. Typed, versioned event contract (`EventMap`, `EVENT_SCHEMA_VERSION`).
2. Envelope with `source`, timestamp, version.
3. Events are facts ("order.statusChanged"), not commands.
4. Remotes never import each other.
5. Replay/history for late subscribers (`onWithReplay`).
6. Allow-listed navigation (`NavigationBridge`).
7. Safety net: bus on `globalThis` with `Symbol.for`.
**Why not a shared global store?** It couples teams and schema; events keep loose coupling.
**Shell→remote data?** Session/theme services and route inputs. **Remote→shell?** Events.

## 5. Routing
Shell owns top-level routes; remotes own child routes (`loadChildren`). Avoid duplicate routers. Use `canMatch` guards before loading remotes. Deep links work because the shell route prefix matches the remote's routes.

## 6. Authentication and security
- Auth lives in the shell; remotes read `SessionService`.
- Interceptor attaches tokens only to trusted `/api/` URLs (prevents leaking tokens to third-party origins; a real bug fixed in this project).
- Keep tokens in memory (this demo uses sessionStorage); use OIDC + PKCE; BFF pattern for high security.
- Server-side enforces authorization; client guards are UX only.
- Security: CSP, SRI/integrity for remote entries, CORS allow-list, trust only manifest origins, dependency scanning, no `postMessage` without origin checks.

## 7. State management
Local state in each remote (signals stores, `resource`). Cross-app state only via the event bus or a backend. Avoid shared mutable state.

## 8. Styling and design system
Shared design tokens as CSS variables (`tokens.scss`, `data-theme`), component library versioned separately, scoped styles (emulated encapsulation), avoid global CSS leaks, prefix global classes.

## 9. Performance
Lazy-load remotes, share heavy libs, `@defer`, preload on hover/idle, cache hashed chunks immutably, `remoteEntry.json` no-cache, budgets in CI, avoid duplicate framework copies, monitor bundle size per remote.

## 10. Resilience
Timeout + `RemoteLoadError` → fallback page with retry (shell route `/unavailable`); health probe per remote (`remote-registry`); circuit-breaker/retry; graceful degradation of nav; feature flags to hide failing remotes.

## 11. Testing
Unit tests per remote; component tests; contract tests for events and exposed modules (consumer-driven); e2e smoke through shell (Playwright); standalone remote tests with mock session; visual regression; compatibility tests against latest shell.

## 12. CI/CD
Independent pipelines per app; deploy remote → update manifest/version (or manifest pulls `latest`); canary and rollback by repointing the manifest; affected-only builds (Nx); versioned artifacts; smoke test after deploy.

## 13. Observability
Tag logs/errors with `MFE_NAME` and version, correlation IDs across apps, Real User Monitoring for remote load time, error boundaries, central error reporting (Sentry etc.).

## 14. Monorepo vs polyrepo
Monorepo: easy sharing, atomic changes, tools (Nx). Polyrepo: strict ownership, independent tooling. Choose by team autonomy needs; this project is a monorepo with independent builds.

## 15. Migration
Strangler pattern: shell wraps the legacy app, carve out one route at a time into remotes; keep legacy and new in parallel; shared auth first.

## 16. Scenario-based questions
1. **A remote is down in production.** Timeout → unavailable page with retry, shell stays usable, alert on health probe, roll back manifest.
2. **Remote ships a breaking event change.** Version envelope, support N-1, contract tests in CI, deprecate before removal.
3. **Angular upgrade across 5 teams.** Upgrade in windows: shell and remotes support a compatibility range; upgrade shared kernel first; use feature flags; avoid big-bang.
4. **Two Angular copies are loaded, DI breaks.** Ensure shared singletons and matching versions; check `federation.config.js` shared config.
5. **Token leaked to wrong origin / CORS preflight on assets.** Restrict interceptor to trusted `/api/` URLs (fixed here).
6. **User loses access mid-session.** Session service emits; guards re-run; server rejects with 401/403; redirect to `/forbidden`.
7. **Orders needs data from Analytics.** Do not import; publish events or expose via backend API; if needed, a shared read model.
8. **Slow first load.** Lazy remotes, preload likely routes, shared deps, CDN, bundle budgets.
9. **Different teams use different UI styles.** Shared tokens and component library, design review, visual tests.
10. **Rollback a bad remote release.** Repoint the manifest to previous `remoteEntry.json`; immutable hashed chunks make this safe.
11. **Events fire before a remote loads.** Use `onWithReplay` and bus history.
12. **Event source is wrong.** Provide `MFE_NAME` at route level (bug found and fixed here because root provider defaulted to `shell`).
13. **Multi-tenant or A/B per user.** Manifest per tenant or feature flags decided in the shell.
14. **SEO/SSR needed.** Hard with runtime federation; render the shell on the server selectively or keep SEO pages outside MFE.
15. **Debugging in prod.** Source maps, per-MFE version tags in logs, trace IDs.
16. **Should we adopt MFE for a 4-person team?** Probably not; use modular monolith with lazy routes and clear boundaries.

## 17. Quick-fire
- What is an import map? Maps module specifiers to URLs in the browser.
- `remoteEntry.json`? Metadata of exposed modules and shared deps.
- Why signals for the bus? Easy reactive consumption (`payloadSignal`) without manual unsubscribe.
- How to avoid memory leaks? `takeUntilDestroyed`, destroy-scoped subscriptions.
- Can remotes run standalone? Yes, with a mock session (see each remote's `app.config.ts`).
