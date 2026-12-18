import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { DateRange, EventBus } from '@mfe/shared';
import { AnalyticsStore } from '../analytics.store';

const W = 720;
const H = 240;
const PAD = 8;

@Component({
  selector: 'app-analytics-page',
  imports: [CurrencyPipe, DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './analytics-page.html',
  styleUrl: './analytics-page.scss',
})
export class AnalyticsPage {
  protected readonly store = inject(AnalyticsStore);
  private readonly bus = inject(EventBus);

  protected readonly ranges: readonly DateRange[] = ['7d', '30d', '90d'];
  protected readonly width = W;
  protected readonly height = H;

  protected readonly liveFeed = computed(() =>
    this.bus
      .history()
      .filter((e) => e.type === 'orders/created' || e.type === 'orders/status-changed')
      .slice(0, 6),
  );

  /** Pre-computed SVG geometry keeps the template free of logic. */
  protected readonly chart = computed(() => {
    const data = this.store.series.value() ?? [];
    if (!data.length) return { line: '', area: '', bars: [] as { x: number; y: number; h: number; w: number }[] };
    const max = Math.max(...data.map((d) => d.revenue)) * 1.1;
    const step = (W - PAD * 2) / Math.max(data.length - 1, 1);
    const pts = data.map((d, i) => ({ x: PAD + i * step, y: H - PAD - (d.revenue / max) * (H - PAD * 2) }));
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const area = `${line} L${pts.at(-1)!.x.toFixed(1)},${H - PAD} L${PAD},${H - PAD} Z`;
    const maxOrders = Math.max(...data.map((d) => d.orders));
    const bw = Math.max(2, step * 0.55);
    const bars = data.map((d, i) => {
      const h = (d.orders / maxOrders) * 60;
      return { x: PAD + i * step - bw / 2, y: H - PAD - h, h, w: bw };
    });
    return { line, area, bars };
  });

  protected choose(range: DateRange): void {
    this.store.setRange(range);
  }

  protected openOrders(): void {
    this.bus.publish('shell/navigation-requested', { path: '/orders' });
  }
}
