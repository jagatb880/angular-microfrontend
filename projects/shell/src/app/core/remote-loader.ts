import { loadRemoteModule } from '@angular-architects/native-federation';
import { Routes } from '@angular/router';

export class RemoteLoadError extends Error {
  constructor(
    readonly remote: string,
    cause: unknown,
  ) {
    super(`Remote "${remote}" failed to load`, { cause });
    this.name = 'RemoteLoadError';
  }
}

const TIMEOUT_MS = 8000;

/**
 * Loads a remote's exposed routes with a timeout. A failure is thrown (not swallowed) so the
 * router does not cache it; the navigation error handler then shows a retryable fallback page.
 */
export async function loadRemoteRoutes(remote: string): Promise<Routes> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`timeout after ${TIMEOUT_MS}ms`)), TIMEOUT_MS);
    });
    const module = await Promise.race([
      loadRemoteModule<{ default: Routes }>(remote, './routes'),
      timeout,
    ]);
    return module.default;
  } catch (cause) {
    throw new RemoteLoadError(remote, cause);
  } finally {
    clearTimeout(timer);
  }
}
