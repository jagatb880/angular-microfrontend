import { Routes } from '@angular/router';
import { EventBus, MFE_NAME } from '@mfe/shared';
import { OrdersStore } from './orders.store';

/**
 * Exposed to the shell via federation ('./routes'); also the root routes when run standalone.
 * Route-level providers give this remote its own EventBus facade so events carry
 * source "mfe-orders" instead of the shell's name.
 */
export const ORDERS_ROUTES: Routes = [
  {
    path: '',
    title: 'Orders',
    providers: [{ provide: MFE_NAME, useValue: 'mfe-orders' }, EventBus, OrdersStore],
    loadComponent: () => import('./pages/orders-page').then((m) => m.OrdersPage),
  },
];

export default ORDERS_ROUTES;
