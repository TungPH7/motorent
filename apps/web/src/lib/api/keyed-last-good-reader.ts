export interface KeyedLastGoodReaderOptions {
  /** Names the source in warnings. */
  label: string;
  /** An answer this young is served from memory; an older one is read again first. */
  freshForMs: number;
  /** After a failure the key is left alone this long, so an outage is not hammered. */
  retryAfterMs: number;
  /** True for an error that means the source no longer has the key (not that it is down). */
  isGone?: (error: unknown) => boolean;
  now?: () => number;
  warn?: (message: string) => void;
}

interface Entry<T> {
  lastGood: T | undefined;
  lastGoodAt: number;
  lastFailureAt: number;
  inFlight: Promise<T | undefined> | undefined;
}

/**
 * LastGoodReader for many keys (one article each): each key's answer is kept in this server
 * process, served from memory while fresh, read again once older, shared by requests that arrive
 * together. When a read fails the key's last good answer is served, or undefined when it never had
 * one. A key the source reports gone is dropped and the error passed on, so the caller can say 404.
 * `retain` drops the keys the source no longer lists, so memory does not grow with every odd slug.
 */
export class KeyedLastGoodReader<T> {
  private readonly entries = new Map<string, Entry<T>>();
  private readonly now: () => number;
  private readonly warn: (message: string) => void;

  constructor(private readonly options: KeyedLastGoodReaderOptions) {
    this.now = options.now ?? (() => Date.now());
    this.warn = options.warn ?? ((message) => console.warn(message));
  }

  get(key: string, read: () => Promise<T>): Promise<T | undefined> {
    const entry = this.entryFor(key);
    const now = this.now();
    if (entry.lastGood !== undefined && now - entry.lastGoodAt < this.options.freshForMs) {
      return Promise.resolve(entry.lastGood);
    }
    if (now - entry.lastFailureAt < this.options.retryAfterMs) {
      return Promise.resolve(entry.lastGood);
    }
    entry.inFlight ??= this.readOnce(key, entry, read).finally(() => {
      entry.inFlight = undefined;
    });
    return entry.inFlight;
  }

  /** Forgets every key not in `keys`. */
  retain(keys: ReadonlySet<string>): void {
    for (const key of this.entries.keys()) {
      if (!keys.has(key)) this.entries.delete(key);
    }
  }

  private entryFor(key: string): Entry<T> {
    let entry = this.entries.get(key);
    if (!entry) {
      entry = {
        lastGood: undefined,
        lastGoodAt: Number.NEGATIVE_INFINITY,
        lastFailureAt: Number.NEGATIVE_INFINITY,
        inFlight: undefined,
      };
      this.entries.set(key, entry);
    }
    return entry;
  }

  private async readOnce(
    key: string,
    entry: Entry<T>,
    read: () => Promise<T>,
  ): Promise<T | undefined> {
    try {
      const answer = await read();
      entry.lastGood = answer;
      entry.lastGoodAt = this.now();
      return answer;
    } catch (error) {
      if (this.options.isGone?.(error)) {
        this.entries.delete(key);
        throw error;
      }
      entry.lastFailureAt = this.now();
      this.warn(
        `${this.options.label} ${key}: ${error instanceof Error ? error.message : String(error)}; ` +
          `showing ${entry.lastGood === undefined ? 'nothing' : 'the last good answer'}`,
      );
      return entry.lastGood;
    }
  }
}
