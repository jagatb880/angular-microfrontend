import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService, PERSONAS, roleLabel } from '../core/auth.service';

@Component({
  selector: 'app-login-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="login">
      <h1>Welcome back</h1>
      <p>Pick a demo identity. Each role unlocks different micro frontends.</p>
      <ul>
        @for (p of personas; track p.id) {
          <li>
            <button type="button" (click)="signIn(p)">
              <span class="avatar" aria-hidden="true">{{ p.name[0] }}</span>
              <span class="who"><strong>{{ p.name }}</strong><small>{{ label(p.roles) }}</small></span>
            </button>
          </li>
        }
      </ul>
    </section>
  `,
  styles: `
    .login { max-width: 460px; margin: 6vh auto; background: var(--surface); border: 1px solid var(--border); border-radius: 20px; padding: 2rem; box-shadow: var(--shadow); }
    h1 { margin: 0 0 0.25rem; }
    p { color: var(--text-muted); margin: 0 0 1.25rem; }
    ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.75rem; }
    button { width: 100%; display: flex; align-items: center; gap: 0.9rem; text-align: left; font: inherit; color: var(--text); background: var(--surface-2); border: 1px solid var(--border); border-radius: 14px; padding: 0.8rem 1rem; cursor: pointer; transition: transform 0.15s, border-color 0.15s; }
    button:hover { border-color: var(--primary); transform: translateY(-2px); }
    .avatar { width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; font-weight: 700; background: var(--primary); color: var(--primary-contrast); }
    .who { display: grid; }
    small { color: var(--text-muted); text-transform: capitalize; }
  `,
})
export class LoginPage {
  /** Bound from the ?redirect= query param (withComponentInputBinding). */
  readonly redirect = input<string>('/');

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly personas = PERSONAS;
  protected readonly label = roleLabel;

  protected signIn(user: (typeof PERSONAS)[number]): void {
    this.auth.signInAs(user);
    const target = this.redirect();
    void this.router.navigateByUrl(target.startsWith('/') && !target.startsWith('//') ? target : '/');
  }
}
