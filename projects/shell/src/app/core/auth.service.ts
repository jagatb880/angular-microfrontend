import { Injectable, inject } from '@angular/core';
import { Role, SessionService, UserProfile } from '@mfe/shared';

export const PERSONAS: readonly UserProfile[] = [
  { id: 'u-admin', name: 'Ava Admin', email: 'ava@example.com', roles: ['admin'] },
  { id: 'u-analyst', name: 'Noah Analyst', email: 'noah@example.com', roles: ['analyst'] },
  { id: 'u-support', name: 'Sam Support', email: 'sam@example.com', roles: ['support'] },
];

export const roleLabel = (roles: readonly Role[]): string => roles.join(', ');

const KEY = 'mfe.persona';

/** Demo identity provider. In production this is OIDC (code + PKCE) and the token is short-lived. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly session = inject(SessionService);

  signInAs(user: UserProfile): void {
    this.session.signIn(user, `demo.${user.id}.${crypto.randomUUID()}`);
    sessionStorage.setItem(KEY, user.id);
  }

  signOut(): void {
    this.session.signOut();
    sessionStorage.removeItem(KEY);
  }

  restore(): void {
    const id = sessionStorage.getItem(KEY);
    const user = PERSONAS.find((p) => p.id === id);
    if (user) this.signInAs(user);
  }
}
