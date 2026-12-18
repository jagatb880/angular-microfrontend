import { DestroyRef, Injectable, InjectionToken, Signal, inject, signal } from '@angular/core';
import { Observable, Subject, filter, map, startWith } from 'rxjs';
import { EVENT_SCHEMA_VERSION, EventMap, EventType, MfeEvent } from './events';

/** Each app provides its own name so every event carries its origin. */
export const MFE_NAME = new InjectionToken<string>('MFE_NAME', { factory: () => 'unknown' });

const CORE_KEY = Symbol.for('mfe.platform.event-bus.v1');
const HISTORY_LIMIT = 50;

interface BusCore {
  readonly stream: Subject<MfeEvent>;
  readonly last: Map<EventType, MfeEvent>;
  readonly history: MfeEvent[];
}

/**
 * The bus core lives on globalThis, not inside a service instance. If the shared
 * library is ever bundled twice (version drift, failed singleton negotiation) all
 * copies still talk through the same stream.
 */
function core(): BusCore {
  const g = globalThis as unknown as Record<symbol, BusCore | undefined>;
  return (g[CORE_KEY] ??= { stream: new Subject<MfeEvent>(), last: new Map(), history: [] });
}

@Injectable({ providedIn: 'root' })
export class EventBus {
  private readonly source = inject(MFE_NAME);
  private readonly destroyRef = inject(DestroyRef);
  private readonly bus = core();
  private readonly _history = signal<readonly MfeEvent[]>([...this.bus.history]);

  /** Live, newest-first log. Handy for the shell's communication inspector. */
  readonly history = this._history.asReadonly();

  constructor() {
    const sub = this.bus.stream.subscribe(() => this._history.set([...this.bus.history]));
    this.destroyRef.onDestroy(() => sub.unsubscribe());
  }

  publish<T extends EventType>(
    type: T,
    payload: EventMap[T],
    options: { correlationId?: string } = {},
  ): MfeEvent<T> {
    const event: MfeEvent<T> = {
      id: crypto.randomUUID(),
      type,
      version: EVENT_SCHEMA_VERSION,
      source: this.source,
      timestamp: Date.now(),
      payload: Object.freeze({ ...payload }) as EventMap[T],
      ...options,
    };
    this.bus.last.set(type, event);
    this.bus.history.unshift(event);
    this.bus.history.length = Math.min(this.bus.history.length, HISTORY_LIMIT);
    this.bus.stream.next(event);
    return event;
  }

  /** Future events of one type. Events from an unknown schema version are ignored. */
  on<T extends EventType>(type: T): Observable<MfeEvent<T>> {
    return this.bus.stream.pipe(
      filter((e): e is MfeEvent<T> => e.type === type && e.version === EVENT_SCHEMA_VERSION),
    );
  }

  /** Replays the most recent event first, so late-loaded remotes catch up. */
  onWithReplay<T extends EventType>(type: T): Observable<MfeEvent<T>> {
    const last = this.bus.last.get(type) as MfeEvent<T> | undefined;
    return last ? this.on(type).pipe(startWith(last)) : this.on(type);
  }

  /** Signal of the latest payload of an event type, auto-unsubscribed with the caller. */
  payloadSignal<T extends EventType>(type: T): Signal<EventMap[T] | undefined> {
    const value = signal<EventMap[T] | undefined>(undefined);
    const sub = this.onWithReplay(type)
      .pipe(map((e) => e.payload))
      .subscribe((p) => value.set(p));
    this.destroyRef.onDestroy(() => sub.unsubscribe());
    return value.asReadonly();
  }
}
