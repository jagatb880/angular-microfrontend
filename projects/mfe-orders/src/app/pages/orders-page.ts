import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { EventBus, OrderStatus, SessionService } from '@mfe/shared';
import { Order, OrdersStore } from '../orders.store';

const STATUSES: readonly OrderStatus[] = ['pending', 'shipped', 'delivered', 'cancelled'];

@Component({
  selector: 'app-orders-page',
  imports: [ReactiveFormsModule, CurrencyPipe, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './orders-page.html',
  styleUrl: './orders-page.scss',
})
export class OrdersPage {
  protected readonly store = inject(OrdersStore);
  private readonly session = inject(SessionService);
  private readonly bus = inject(EventBus);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly statuses = STATUSES;
  protected readonly filter = signal<OrderStatus | 'all'>('all');
  protected readonly query = signal('');

  protected readonly canEdit = computed(
    () => this.session.hasRole('admin') || this.session.hasRole('support'),
  );

  protected readonly visible = computed(() => {
    const status = this.filter();
    const q = this.query().trim().toLowerCase();
    return this.store
      .orders()
      .filter((o) => (status === 'all' || o.status === status) && (!q || this.matches(o, q)));
  });

  protected readonly activity = computed(() =>
    this.bus
      .history()
      .filter((e) => e.type.startsWith('orders/'))
      .slice(0, 5),
  );

  protected readonly form = this.fb.group({
    customer: ['', [Validators.required, Validators.minLength(2)]],
    amount: [0, [Validators.required, Validators.min(1)]],
  });

  protected submit(): void {
    if (this.form.invalid || !this.canEdit()) {
      this.form.markAllAsTouched();
      return;
    }
    const { customer, amount } = this.form.getRawValue();
    const order = this.store.create(customer.trim(), amount);
    this.bus.publish('ui/toast-requested', { level: 'success', message: `${order.id} created` });
    this.form.reset({ customer: '', amount: 0 });
  }

  protected changeStatus(order: Order, event: Event): void {
    const value = (event.target as HTMLSelectElement).value as OrderStatus;
    this.store.updateStatus(order.id, value);
  }

  protected openAnalytics(): void {
    this.bus.publish('shell/navigation-requested', { path: '/analytics' });
  }

  private matches(o: Order, q: string): boolean {
    return o.id.toLowerCase().includes(q) || o.customer.toLowerCase().includes(q);
  }
}
