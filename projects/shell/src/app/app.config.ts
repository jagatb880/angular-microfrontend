import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  RedirectCommand,
  Router,
  provideRouter,
  withComponentInputBinding,
  withNavigationErrorHandler,
  withViewTransitions,
} from '@angular/router';
import { MFE_NAME, ThemeService, authInterceptor } from '@mfe/shared';
import { NavigationBridge } from './core/navigation-bridge';
import { AuthService } from './core/auth.service';
import { RemoteLoadError } from './core/remote-loader';
import { ToastService } from './core/toast.service';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withViewTransitions(),
      withNavigationErrorHandler(({ error, url }) => {
        const router = inject(Router);
        if (error instanceof RemoteLoadError) {
          console.error(error);
          return new RedirectCommand(
            router.createUrlTree(['/unavailable'], {
              queryParams: { remote: error.remote, retry: url },
            }),
          );
        }
        throw error;
      }),
    ),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    { provide: MFE_NAME, useValue: 'shell' },
    provideAppInitializer(() => {
      inject(ThemeService);
      inject(ToastService);
      inject(NavigationBridge);
      inject(AuthService).restore();
    }),
  ],
};
