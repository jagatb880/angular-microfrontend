import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EventBus, SessionService } from '@mfe/shared';
import { RemoteRegistry } from '../core/remote-registry';

@Component({
  selector: 'app-home-page',
  imports: [RouterLink, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home-page.html',
  styleUrl: './home-page.scss',
})
export class HomePage {
  protected readonly session = inject(SessionService);
  protected readonly registry = inject(RemoteRegistry);
  private readonly bus = inject(EventBus);

  protected readonly events = computed(() => this.bus.history().slice(0, 12));
  protected readonly bySource = computed(() => {
    const counts = new Map<string, number>();
    for (const e of this.bus.history()) counts.set(e.source, (counts.get(e.source) ?? 0) + 1);
    return [...counts.entries()];
  });

  protected payload(value: unknown): string {
    return JSON.stringify(value);
  }
}
