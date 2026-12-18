/**
 * Versioned event contract shared by the shell and every remote.
 * Rule: events are facts about the past, names are `<domain>/<verb-past-tense>`,
 * payloads are plain serialisable data (no classes, no functions, no DOM nodes).
 * Breaking a payload => bump EVENT_SCHEMA_VERSION and keep the old shape for one release.
 */
export const EVENT_SCHEMA_VERSION = 1 as const;

export type OrderStatus = 'pending' | 'shipped' | 'delivered' | 'cancelled';
export type DateRange = '7d' | '30d' | '90d';
export type ToastLevel = 'info' | 'success' | 'warning' | 'error';

export interface EventMap {
  'orders/created': { orderId: string; customer: string; amount: number };
  'orders/status-changed': { orderId: string; status: OrderStatus; amount: number };
  'analytics/range-changed': { range: DateRange };
  'analytics/report-exported': { range: DateRange; rows: number };
  'shell/navigation-requested': { path: string };
  'shell/session-changed': { userId: string | null };
  'ui/toast-requested': { level: ToastLevel; message: string };
}

export type EventType = keyof EventMap;

export interface MfeEvent<T extends EventType = EventType> {
  readonly id: string;
  readonly type: T;
  readonly version: typeof EVENT_SCHEMA_VERSION;
  readonly source: string;
  readonly timestamp: number;
  readonly correlationId?: string;
  readonly payload: EventMap[T];
}
