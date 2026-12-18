# Project Flow

Angular 21 micro frontend platform using **Native Federation** (`@angular-architects/native-federation`).

| App | Port | Role | Exposes |
|-----|------|------|---------|
| `shell` | 4200 | Host: layout, auth, routing, theme, toasts, remote health | - |
| `mfe-orders` | 4201 | Remote: orders CRUD | `./routes` |
| `mfe-analytics` | 4202 | Remote: KPIs, charts, live feed | `./routes` |
| `@mfe/shared` | - | Shared kernel (source alias, singleton via `sharedMappings`) | event bus, session, theme, auth interceptor, tokens |

## Architecture

```
Browser
  └─ Shell (4200)
       ├─ federation.manifest.json  → remote name → remoteEntry.json URL
       ├─ /orders     → loadRemoteModule('mfe-orders','./routes')    → 4201
       └─ /analytics  → loadRemoteModule('mfe-analytics','./routes') → 4202
  Shared singleton: @mfe/shared (EventBus, SessionService, ThemeService)
```

## Runtime flow
1. Shell boots via `initFederation(manifest)`; remote entries are discovered at runtime (no rebuild to repoint remotes).
2. App initializer restores the session (sessionStorage), theme, toast and navigation bridge.
3. Route `/orders` passes `authGuard` + `requireRole`, then lazy-loads the remote routes with an 8s timeout.
4. On failure `RemoteLoadError` → `/unavailable`; retry reloads the shell so federation can register a recovered remote.
5. The remote's route-level providers set `MFE_NAME`, `EventBus` and its store, so events carry the right `source`.

## Communication
| Direction | Mechanism |
|-----------|-----------|
| Shell → remotes | Shared `SessionService` (user, role, token), `ThemeService` (`data-theme`), route inputs |
| Remote → shell | Typed events on `EventBus` (toasts, unread badge), `NavigationBridge` (allow-listed paths `/`, `/orders`, `/analytics`) |
| Remote → remote | Events only, never direct imports (Orders publishes, Analytics consumes) |

Event contract (`projects/shared/src/lib/events.ts`): typed `EventMap`, versioned envelope `{ type, version, source, timestamp, payload }`, `EVENT_SCHEMA_VERSION = 1`. The bus core lives on `globalThis` under `Symbol.for(...)` as a safety net if the shared lib is bundled twice. It supports `publish`, `on`, `onWithReplay`, `payloadSignal`, and keeps the last 50 events.

Example: change order status → `OrdersStore.updateStatus` publishes `order.statusChanged` → Analytics live totals update, shell shows a toast and inspector entry.

## Safety properties
- Auth interceptor attaches the bearer token only to same-origin/trusted-origin `/api/` URLs (avoids token leakage and CORS preflights on static assets).
- Navigation bridge uses an allow-list.
- Role-based route guards plus role-based UI.
- Remotes are isolated: one down does not break the shell.

## Angular features used
Standalone components, signals, `linkedSignal`, `resource`/`httpResource`, `@defer`, native control flow, OnPush, zoneless-friendly code, router input binding, view transitions, `inject()`, functional guards/interceptors.

## Layout
```
projects/shared/src   events, event-bus, session, theme, auth.interceptor, styles/tokens.scss
projects/shell        host app, core/ (remote-loader, guards, toast, bridge, registry, auth), pages/
projects/mfe-orders   orders.routes.ts, orders.store.ts, pages/
projects/mfe-analytics analytics.routes.ts, analytics.store.ts, pages/
```

## Production notes
Serve a manifest per environment; cache `remoteEntry.json` with `no-cache` and hashed chunks immutably; configure CORS on remote origins; use OIDC + PKCE with in-memory tokens; add event contract tests; send telemetry (remote load time/failures).
