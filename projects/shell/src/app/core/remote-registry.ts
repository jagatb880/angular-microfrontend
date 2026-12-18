import { Injectable, resource, signal } from '@angular/core';

export type Health = 'checking' | 'online' | 'offline';

export interface RemoteStatus {
  readonly name: string;
  readonly url: string;
  readonly health: Health;
}

/** Reads the same federation manifest the runtime uses and probes each remoteEntry.json. */
@Injectable({ providedIn: 'root' })
export class RemoteRegistry {
  private readonly tick = signal(0);

  readonly remotes = resource({
    params: () => this.tick(),
    loader: async ({ abortSignal }): Promise<RemoteStatus[]> => {
      const manifest = (await (
        await fetch('federation.manifest.json', { signal: abortSignal })
      ).json()) as Record<string, string>;
      return Promise.all(
        Object.entries(manifest).map(async ([name, url]) => {
          try {
            const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(2500) });
            return { name, url, health: res.ok ? 'online' : 'offline' } as RemoteStatus;
          } catch {
            return { name, url, health: 'offline' } as RemoteStatus;
          }
        }),
      );
    },
  });

  refresh(): void {
    this.tick.update((n) => n + 1);
  }
}
