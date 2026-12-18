import { Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EventBus, ToastLevel } from '@mfe/shared';

export interface Toast {
  readonly id: string;
  readonly level: ToastLevel;
  readonly message: string;
}

/** Remotes never render toasts themselves; they ask the shell via `ui/toast-requested`. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly _toasts = signal<readonly Toast[]>([]);
  readonly toasts = this._toasts.asReadonly();

  constructor() {
    inject(EventBus)
      .on('ui/toast-requested')
      .pipe(takeUntilDestroyed())
      .subscribe((e) => this.show(e.payload.level, e.payload.message));
  }

  show(level: ToastLevel, message: string): void {
    const toast: Toast = { id: crypto.randomUUID(), level, message: message.slice(0, 160) };
    this._toasts.update((list) => [...list.slice(-3), toast]);
    setTimeout(() => this.dismiss(toast.id), 4000);
  }

  dismiss(id: string): void {
    this._toasts.update((list) => list.filter((t) => t.id !== id));
  }
}
