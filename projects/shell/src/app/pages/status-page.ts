import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-status-page',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="status" role="alert">
      <h1>{{ title() }}</h1>
      <p>{{ message() }}</p>
      <div class="actions">
        @if (kind() === 'unavailable' && retryUrl(); as url) {
          <a class="btn" [href]="url">Try again</a>
        }
        <a class="btn ghost" routerLink="/">Back to dashboard</a>
      </div>
    </section>
  `,
  styles: `
    .status { max-width: 520px; margin: 8vh auto; text-align: center; background: var(--surface); border: 1px solid var(--border); border-radius: 20px; padding: 2.5rem 2rem; box-shadow: var(--shadow); }
    h1 { margin: 0 0 0.5rem; }
    p { color: var(--text-muted); margin: 0 0 1.5rem; }
    .actions { display: flex; gap: 0.75rem; justify-content: center; flex-wrap: wrap; }
    .btn { font-weight: 600; text-decoration: none; border-radius: 10px; padding: 0.65rem 1.1rem; background: var(--primary); color: var(--primary-contrast); }
    .btn.ghost { background: var(--primary-soft); color: var(--primary); }
  `,
})
export class StatusPage {
  /** From route data, via withComponentInputBinding. */
  readonly kind = input<'unavailable' | 'forbidden' | 'not-found'>('not-found');
  readonly remote = input<string>();
  readonly retry = input<string>();

  // Retry uses a full navigation to reinitialize federation and clear failed module imports.
  protected readonly retryUrl = computed(() => {
    const url = this.retry();
    return url && /^\/(?![\/\\])[^\\\u0000-\u001f\u007f]*$/.test(url) ? url : undefined;
  });

  protected readonly title = computed(() => {
    switch (this.kind()) {
      case 'unavailable':
        return 'This section is temporarily unavailable';
      case 'forbidden':
        return 'You do not have access';
      default:
        return 'Page not found';
    }
  });

  protected readonly message = computed(() => {
    switch (this.kind()) {
      case 'unavailable':
        return `The "${this.remote() ?? 'remote'}" app could not be loaded. The rest of the platform keeps working — retry in a moment.`;
      case 'forbidden':
        return 'Your role does not include this application. Switch identity from the top bar.';
      default:
        return 'The page you are looking for does not exist.';
    }
  });
}
