import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { SessionService } from './session';

const TRUSTED_ORIGINS = new Set<string>([
  'http://localhost:4200',
  'http://localhost:4201',
  'http://localhost:4202',
]);

/**
 * Attaches the bearer token only to API calls (`/api/...`) on same-origin or allow-listed hosts.
 * Static assets never get it: that would trigger CORS preflights, and a remote can never leak
 * the user's token to a third party by calling a foreign URL.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(SessionService).accessToken();
  if (!token) return next(req);

  const url = new URL(req.url, globalThis.location.origin);
  const trusted = url.origin === globalThis.location.origin || TRUSTED_ORIGINS.has(url.origin);
  const isApi = url.pathname.startsWith('/api/');
  return next(trusted && isApi ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req);
};
