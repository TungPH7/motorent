export interface LastGoodReaderOptions<T> {
  /** Names the source in warnings. */
  label: string;
  /** One read of the source; throws when it cannot answer. */
  read: () => Promise<T>;
  /** What to show before any good answer. */
  fallback: T;
  /** An answer this young is served from memory; an older one is read again first. */
  freshForMs: number;
  /** After a failure the source is left alone this long, so an outage is not hammered. */
  retryAfterMs: number;
  now?: () => number;
  warn?: (message: string) => void;
}

/**
 * The api's answer kept in this server process: served from memory while fresh, read again (and
 * waited for) once older, shared by requests that arrive together. When the source fails, the last
 * good answer, else the fallback: a page never fails because the api does.
 */
export class LastGoodReader<T> {
  private lastGood: T | undefined;
  private lastGoodAt = Number.NEGATIVE_INFINITY;
  private lastFailureAt = Number.NEGATIVE_INFINITY;
  private inFlight: Promise<T> | undefined;
  private readonly now: () => number;
  private readonly warn: (message: string) => void;

  constructor(private readonly options: LastGoodReaderOptions<T>) {
    this.now = options.now ?? Date.now;
    this.warn = options.warn ?? ((message) => console.warn(message));
  }

  get(): Promise<T> {
    const now = this.now();
    if (this.lastGood !== undefined && now - this.lastGoodAt < this.options.freshForMs) {
      return Promise.resolve(this.lastGood);
    }
    if (now - this.lastFailureAt < this.options.retryAfterMs) return Promise.resolve(this.saved());
    this.inFlight ??= this.readOnce().finally(() => {
      this.inFlight = undefined;
    });
    return this.inFlight;
  }

  private async readOnce(): Promise<T> {
    try {
      const answer = await this.options.read();
      this.lastGood = answer;
      this.lastGoodAt = this.now();
      return answer;
    } catch (error) {
      this.lastFailureAt = this.now();
      this.warn(
        `${this.options.label}: ${error instanceof Error ? error.message : String(error)}; ` +
          `showing ${this.lastGood === undefined ? 'the fallback' : 'the last good answer'}`,
      );
      return this.saved();
    }
  }

  private saved(): T {
    return this.lastGood ?? this.options.fallback;
  }
}
