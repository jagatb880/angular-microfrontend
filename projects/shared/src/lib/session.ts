import { Injectable, computed, inject, signal } from '@angular/core';
import { EventBus } from './event-bus';

export type Role = 'admin' | 'analyst' | 'support';

export interface UserProfile {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly roles: readonly Role[];
}

/**
 * Single source of truth for identity. The shell owns writes (login/logout);
 * remotes only read. State is shared through the singleton service (signals),
 * and announced on the bus for consumers that are not Angular.
 */
@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly bus = inject(EventBus);
  private readonly _user = signal<UserProfile | null>(null);
  private readonly _token = signal<string | null>(null);

  readonly user = this._user.asReadonly();
  readonly isAuthenticated = computed(() => this._user() !== null);
  readonly roles = computed(() => this._user()?.roles ?? []);

  /** Used by the HTTP interceptor only; never render or log it. */
  accessToken(): string | null {
    return this._token();
  }

  hasRole(role: Role): boolean {
    return this.roles().includes(role);
  }

  signIn(user: UserProfile, token: string): void {
    this._user.set(user);
    this._token.set(token);
    this.bus.publish('shell/session-changed', { userId: user.id });
  }

  signOut(): void {
    this._user.set(null);
    this._token.set(null);
    this.bus.publish('shell/session-changed', { userId: null });
  }
}
