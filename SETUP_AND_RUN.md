# Setup and Running

## Prerequisites
Node 20.19+ (tested on 24), npm 10+.

## Install and run
```powershell
npm install
npm run warmup   # optional, one-time: avoids a first-start cache race
npm start        # runs all three apps
```

| App | URL |
|-----|-----|
| Shell | http://localhost:4200 |
| Orders | http://localhost:4201 |
| Analytics | http://localhost:4202 |

Open the shell only; remotes are loaded into it. Each remote also runs standalone on its own port.

Run one app: `npm run start:shell`, `npm run start:orders`, `npm run start:analytics`.

## Demo users
| Persona | Role | Access |
|---------|------|--------|
| Ava | admin | Orders (edit/create/cancel), Analytics |
| Noah | analyst | Analytics |
| Sam | support | Orders only |

## Walkthrough
1. Sign in as Ava.
2. Orders → create an order, then cancel one: toasts appear in the shell.
3. Analytics → "Live from Orders app" count increases, feed updates.
4. Home → remote health and the communication inspector show events with `source: mfe-orders`.
5. Toggle dark/light theme.
6. Failure test: start the apps separately, stop Orders, reload the shell, and open `/orders`. Restart Orders and select **Try again**; the shell reloads and retries federation.

## Build
Stop the dev servers before `npm run build:all` (output in `dist/`, production config). Builds and dev servers share federation output files; restart the servers after a build.

## Deployment
Deploy each app to its own origin; edit `projects/shell/public/federation.manifest.json` per environment to point at the remote `remoteEntry.json` URLs. Enable CORS for the shell origin on remotes.

## Troubleshooting
- **ENOENT copyfile `.js.map` in `node_modules\.cache\native-federation`** on first start: run `npm run warmup`, then `npm start`.
- **Port in use**: stop the old process or change ports in `angular.json` and the manifest.
- **Remote not loading / CORS**: check the manifest URL and that the remote is running.
- **Stale remote after deploy**: serve `remoteEntry.json` with `Cache-Control: no-cache`.
- npm warnings about unknown configs are harmless.
