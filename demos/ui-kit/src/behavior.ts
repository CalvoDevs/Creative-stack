const HIDDEN = '[oculto]';

// Accept JSON arguments, never an opaque string. For production, pass only
// fields your tool explicitly allows the app to display.
export function safeToolArgs(args: unknown): unknown {
  try {
    const value = typeof args === 'string' ? JSON.parse(args) as unknown : args;
    if (!value || typeof value !== 'object') return HIDDEN;
    return JSON.parse(JSON.stringify(value, (key, item: unknown) => {
      const name = key.toLowerCase().replace(/[^a-z0-9]/g, '');
      return /^(?:cookie|setcookie|authorization|proxyauthorization|credentials?|(?:aws)?(?:accesskey(?:id)?|secretaccesskey)|secretkey|signingkey|encryptionkey)$|(?:apikey|token|secret|password|passphrase|privatekey|clientkey)$/.test(name)
        ? HIDDEN : item;
    }));
  } catch {
    return HIDDEN;
  }
}

export function retryFor(status: 'running' | 'success' | 'error', onRetry: () => void) {
  return status === 'error' ? onRetry : undefined;
}

export type Position = { x: number; y: number };
export const board = { width: 360, height: 224, markSize: 44 };

export function boundAnnotation({ x, y }: Position): Position {
  return {
    x: Math.max(0, Math.min(x, board.width - board.markSize)),
    y: Math.max(0, Math.min(y, board.height - board.markSize)),
  };
}

export function annotationKey({ x, y }: Position, key: string, shift = false): Position | null {
  const step = shift ? 16 : 4;
  switch (key) {
    case 'ArrowLeft': x -= step; break;
    case 'ArrowRight': x += step; break;
    case 'ArrowUp': y -= step; break;
    case 'ArrowDown': y += step; break;
    default: return null;
  }
  return boundAnnotation({ x, y });
}
