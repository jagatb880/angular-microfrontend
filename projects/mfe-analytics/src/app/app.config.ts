import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { MFE_NAME, SessionService, ThemeService, authInterceptor } from '@mfe/shared';
import { ANALYTICS_ROUTES } from './analytics.routes';

/** Used only when the remote runs on its own (port 4202). The shell supplies the real providers. */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(ANALYTICS_ROUTES, withComponentInputBinding()),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    { provide: MFE_NAME, useValue: 'mfe-analytics' },
    provideAppInitializer(() => {
      inject(ThemeService);
      inject(SessionService).signIn(
        { id: 'dev-2', name: 'Dev Analyst', email: 'analyst@example.com', roles: ['analyst'] },
        'dev-token',
      );
    }),
  ],
};
