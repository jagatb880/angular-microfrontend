import { Injectable, computed, inject, resource, signal } from '@angular/core';
import { DateRange, EventBus } from '@mfe/shared';

export interface DailyPoint {
  readonly label: string;
  readonly revenue: number;
  readonly orders: number;
}

const DAYS: Record<DateRange, number> = { '7d': 7, '30d': 30, '90d': 90 };

/** Deterministic pseudo-data so the demo is stable between reloads. */
function buildSeries(range: DateRange): DailyPoint[] {
  const days = DAYS[range];
  return Array.from({ length: days }, (_, i) => {
    const wave = Math.sin(i / 3) * 400 + Math.cos(i / 5) * 250;
    return {
      label: `D-${days - i}`,
      revenue: Math.round(2600 + wave + i * 18),
      orders: Math.round(14 + Math.sin(i / 2) * 5 + i * 0.1),
    };
  });
}

@Injectable({ providedIn: 'root' })
export class AnalyticsStore {
  private readonly bus = inject(EventBus);

  readonly range = signal<DateRange>('30d');

  /** Re-runs (and cancels the in-flight request) whenever the range changes. */
  readonly series = resource({
    params: () => ({ range: this.range() }),
    loader: ({ params, abortSignal }) =>
      new Promise<DailyPoint[]>((resolve, reject) => {
        const timer = setTimeout(() => resolve(buildSeries(params.range)), 450);
        abortSignal.addEventListener('abort', () => {
          clearTimeout(timer);
          reject(new DOMException('Aborted', 'AbortError'));
        });
      }),
  });

  /** Orders created in the Orders remote, read from the shared bus history (works for late joiners). */
  private readonly liveCreated = computed(() =>
    this.bus.history().filter((e) => e.type === 'orders/created'),
  );
  private readonly liveCancelled = computed(() =>
    this.bus.history().filter((e) => e.type === 'orders/status-changed'),
  );

  readonly liveOrderCount = computed(() => this.liveCreated().length);
  readonly liveRevenue = computed(() =>
    this.liveCreated().reduce((sum, e) => sum + ((e.payload as { amount: number }).amount ?? 0), 0),
  );
  readonly liveCancelledValue = computed(() =>
    this.liveCancelled()
      .filter((e) => (e.payload as { status: string }).status === 'cancelled')
      .reduce((sum, e) => sum + ((e.payload as { amount: number }).amount ?? 0), 0),
  );

  readonly totals = computed(() => {
    const data = this.series.value() ?? [];
    const revenue = data.reduce((s, p) => s + p.revenue, 0) + this.liveRevenue() - this.liveCancelledValue();
    const orders = data.reduce((s, p) => s + p.orders, 0) + this.liveOrderCount();
    return { revenue, orders, average: orders ? revenue / orders : 0 };
  });

  constructor() {
    this.bus.onWithReplay('analytics/range-changed').subscribe((e) => this.range.set(e.payload.range));
  }

  setRange(range: DateRange): void {
    this.range.set(range);
    this.bus.publish('analytics/range-changed', { range });
  }

  exportCsv(): void {
    const rows = this.series.value() ?? [];
    const csv = ['label,revenue,orders', ...rows.map((r) => `${r.label},${r.revenue},${r.orders}`)].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `analytics-${this.range()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    this.bus.publish('analytics/report-exported', { range: this.range(), rows: rows.length });
    this.bus.publish('ui/toast-requested', { level: 'success', message: `Exported ${rows.length} rows` });
  }
}
