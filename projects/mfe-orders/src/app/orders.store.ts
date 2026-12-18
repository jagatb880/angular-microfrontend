import { httpResource } from '@angular/common/http';
import { Injectable, computed, inject, linkedSignal } from '@angular/core';
import { EventBus, OrderStatus } from '@mfe/shared';

export interface Order {
  readonly id: string;
  readonly customer: string;
  readonly amount: number;
  readonly status: OrderStatus;
  readonly createdAt: string;
}

/**
 * Resolve assets against THIS bundle's URL, not the page's. When the remote runs inside
 * the shell, a relative 'data/orders.json' would hit the shell's origin and 404.
 */
const ORDERS_URL = new URL('data/orders.json', import.meta.url).href;

@Injectable({ providedIn: 'root' })
export class OrdersStore {
  private readonly bus = inject(EventBus);
  private readonly resource = httpResource<Order[]>(() => ORDERS_URL);

  readonly loading = this.resource.isLoading;
  readonly error = this.resource.error;

  /** Server data seeds the list; local edits then overwrite it (linkedSignal). */
  readonly orders = linkedSignal<Order[] | undefined, readonly Order[]>({
    source: () => (this.resource.hasValue() ? this.resource.value() : undefined),
    computation: (server) => server ?? [],
  });

  readonly pendingCount = computed(() => this.orders().filter((o) => o.status === 'pending').length);
  readonly totalValue = computed(() =>
    this.orders()
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.amount, 0),
  );

  reload(): void {
    this.resource.reload();
  }

  create(customer: string, amount: number): Order {
    const next = Math.max(1000, ...this.orders().map((o) => Number(o.id.split('-')[1]))) + 1;
    const order: Order = {
      id: `ORD-${next}`,
      customer,
      amount,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    this.orders.update((list) => [order, ...list]);
    this.bus.publish('orders/created', { orderId: order.id, customer, amount });
    return order;
  }

  updateStatus(orderId: string, status: OrderStatus): void {
    const current = this.orders().find((o) => o.id === orderId);
    if (!current || current.status === status) return;
    this.orders.update((list) => list.map((o) => (o.id === orderId ? { ...o, status } : o)));
    this.bus.publish('orders/status-changed', { orderId, status, amount: current.amount });
    this.bus.publish('ui/toast-requested', {
      level: status === 'cancelled' ? 'warning' : 'success',
      message: `${orderId} is now ${status}`,
    });
  }
}
