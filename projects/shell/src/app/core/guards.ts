import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';
import { Role, SessionService } from '@mfe/shared';

export const authGuard: CanMatchFn = (_route, segments) => {
  if (inject(SessionService).isAuthenticated()) return true;
  const redirect = '/' + segments.map((s) => s.path).join('/');
  return inject(Router).createUrlTree(['/login'], { queryParams: { redirect } });
};

export const requireRole =
  (...allowed: Role[]): CanMatchFn =>
  () => {
    const session = inject(SessionService);
    return allowed.some((r) => session.hasRole(r)) || inject(Router).createUrlTree(['/forbidden']);
  };
