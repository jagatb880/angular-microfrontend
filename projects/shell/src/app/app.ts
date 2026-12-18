import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { EventBus, SessionService, ThemeService } from '@mfe/shared';
import { AuthService, roleLabel } from './core/auth.service';
import { ToastService } from './core/toast.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly session = inject(SessionService);
  protected readonly theme = inject(ThemeService);
  protected readonly toasts = inject(ToastService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly bus = inject(EventBus);

  protected readonly roleLabel = roleLabel;
  /** New orders raised while the user is elsewhere; cleared on visiting /orders. */
  protected readonly unreadOrders = signal(0);
  protected readonly menuOpen = signal(false);

  constructor() {
    this.bus
      .on('orders/created')
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        if (!this.router.url.startsWith('/orders')) this.unreadOrders.update((n) => n + 1);
      });

    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((e) => {
        this.menuOpen.set(false);
        if (e.urlAfterRedirects.startsWith('/orders')) this.unreadOrders.set(0);
      });
  }

  protected signOut(): void {
    this.auth.signOut();
    void this.router.navigateByUrl('/login');
  }
}
