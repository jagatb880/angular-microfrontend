import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/** Standalone host only. Inside the shell this component is never loaded; ORDERS_ROUTES is. */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="standalone">
      <div class="banner" role="note">Standalone mode — running without the shell (mock admin session).</div>
      <router-outlet />
    </main>
  `,
  styles: `
    .standalone { max-width: 1100px; margin: 0 auto; padding: 1.5rem; }
    .banner { background: var(--info-soft); color: var(--info); border-radius: 10px; padding: 0.5rem 0.9rem; margin-bottom: 1rem; font-size: 0.85rem; }
  `,
})
export class App {}
