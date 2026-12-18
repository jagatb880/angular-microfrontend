import { Injectable, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { EventBus } from '@mfe/shared';

/** Only these targets may be requested by a remote; anything else is dropped and logged. */
const ALLOWED_PATHS = new Set(['/', '/orders', '/analytics']);

/**
 * Remotes do not import the shell's Router. They publish an intent and the shell,
 * which owns the URL, decides whether to honour it.
 */
@Injectable({ providedIn: 'root' })
export class NavigationBridge {
  private readonly router = inject(Router);

  constructor() {
    inject(EventBus)
      .on('shell/navigation-requested')
      .pipe(takeUntilDestroyed())
      .subscribe(({ payload, source }) => {
        if (!ALLOWED_PATHS.has(payload.path)) {
          console.warn(`[shell] blocked navigation to "${payload.path}" requested by ${source}`);
          return;
        }
        void this.router.navigateByUrl(payload.path);
      });
  }
}
