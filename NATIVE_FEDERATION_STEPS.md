# Create the shell and remotes

This is a minimal, new Angular 21 example using Windows **Command Prompt (CMD)**. It creates federation and routing, not this project's custom UI, authentication, or event bus. For the existing project, use [SETUP_AND_RUN.md](./SETUP_AND_RUN.md) instead.

## 1. Create the workspace and applications

Install a supported Node.js version: 20.19+, 22.12+, or 24.x (within those major versions), then run:

```cmd
node --version
npm --version
npx @angular/cli@21.2.8 new mfe-demo --no-create-application --skip-git --package-manager=npm --defaults
cd mfe-demo
npx ng generate application shell --routing --style=scss --defaults
npx ng generate application mfe-orders --routing --style=scss --defaults
npx ng generate application mfe-analytics --routing --style=scss --defaults
npx ng generate component pages/orders-page --project=mfe-orders --type=component --standalone --skip-tests
npx ng generate component pages/analytics-page --project=mfe-analytics --type=component --standalone --skip-tests
```

## 2. Configure Native Federation

Run these commands from `mfe-demo`:

```cmd
npx ng add @angular-architects/native-federation@~21.2.6 --project=shell --type=dynamic-host --port=4200 --skip-confirm
npx ng generate @angular-architects/native-federation:init --project=mfe-orders --type=remote --port=4201
npx ng generate @angular-architects/native-federation:init --project=mfe-analytics --type=remote --port=4202
```

The schematics configure the builders, federation initialization, and `federation.config.js` files. Keep their generated settings; change the following manually.

### Remote routes

Create `projects\mfe-orders\src\app\orders.routes.ts`:

```ts
import { Routes } from '@angular/router';
import { OrdersPageComponent } from './pages/orders-page/orders-page.component';

export default [{ path: '', component: OrdersPageComponent }] satisfies Routes;
```

Create `projects\mfe-analytics\src\app\analytics.routes.ts`:

```ts
import { Routes } from '@angular/router';
import { AnalyticsPageComponent } from './pages/analytics-page/analytics-page.component';

export default [{ path: '', component: AnalyticsPageComponent }] satisfies Routes;
```

In each remote's `federation.config.js`, replace the generated `exposes` entry:

```js
// projects\mfe-orders\federation.config.js
exposes: { './routes': './projects/mfe-orders/src/app/orders.routes.ts' },

// projects\mfe-analytics\federation.config.js
exposes: { './routes': './projects/mfe-analytics/src/app/analytics.routes.ts' },
```

To run each remote standalone too, replace each remote's generated `src\app\app.routes.ts`:

```ts
// mfe-orders
export { default as routes } from './orders.routes';

// mfe-analytics: use this line instead in its own app.routes.ts
// export { default as routes } from './analytics.routes';
```

### Shell manifest and routing

Replace `projects\shell\public\federation.manifest.json` with:

```json
{
  "mfe-orders": "http://localhost:4201/remoteEntry.json",
  "mfe-analytics": "http://localhost:4202/remoteEntry.json"
}
```

Replace `projects\shell\src\app\app.routes.ts`:

```ts
import { Routes } from '@angular/router';
import { loadRemoteModule } from '@angular-architects/native-federation';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'orders' },
  { path: 'orders', loadChildren: () =>
    loadRemoteModule<{ default: Routes }>('mfe-orders', './routes').then(m => m.default) },
  { path: 'analytics', loadChildren: () =>
    loadRemoteModule<{ default: Routes }>('mfe-analytics', './routes').then(m => m.default) },
];
```

Replace each app's `src\app\app.html` with:

```html
<router-outlet />
```

Keep the generated `RouterOutlet` import in each root component. The shell's generated `main.ts` initializes federation using the manifest before bootstrapping; the remotes initialize federation independently.

## 3. Run and build

Open **three CMD windows**, each in `mfe-demo`:

```cmd
:: Window 1
npx ng serve shell --port 4200
```

```cmd
:: Window 2
npx ng serve mfe-orders --port 4201
```

```cmd
:: Window 3
npx ng serve mfe-analytics --port 4202
```

Visit `http://localhost:4200/orders` and `http://localhost:4200/analytics`. Standalone remotes: `http://localhost:4201` and `http://localhost:4202`. Stop each server with Ctrl+C.

After stopping the servers, build from the workspace:

```cmd
npx ng build mfe-orders
npx ng build mfe-analytics
npx ng build shell
```

The existing project adds shared communication and guarded, resilient routes; see [PROJECT_FLOW.md](./PROJECT_FLOW.md).
