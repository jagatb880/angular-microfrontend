import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { MFE_NAME, SessionService, ThemeService, authInterceptor } from '@mfe/shared';
import { ORDERS_ROUTES } from './orders.routes';

/** Used only when the remote runs on its own (port 4201). The shell supplies the real providers. */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(ORDERS_ROUTES, withComponentInputBinding()),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    { provide: MFE_NAME, useValue: 'mfe-orders' },
    provideAppInitializer(() => {
      inject(ThemeService);
      inject(SessionService).signIn(
        { id: 'dev-1', name: 'Dev Admin', email: 'dev@example.com', roles: ['admin'] },
        'dev-token',
      );
    }),
  ],
};
