import { Routes } from '@angular/router';
import { EventBus, MFE_NAME } from '@mfe/shared';
import { AnalyticsStore } from './analytics.store';

/**
 * Exposed to the shell via federation ('./routes'); also the root routes when run standalone.
 * Route-level providers give this remote its own EventBus facade so events carry
 * source "mfe-analytics" instead of the shell's name.
 */
export const ANALYTICS_ROUTES: Routes = [
  {
    path: '',
    title: 'Analytics',
    providers: [{ provide: MFE_NAME, useValue: 'mfe-analytics' }, EventBus, AnalyticsStore],
    loadComponent: () => import('./pages/analytics-page').then((m) => m.AnalyticsPage),
  },
];

export default ANALYTICS_ROUTES;
