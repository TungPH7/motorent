export interface LastGoodReaderOptions<T> {
  /** One read of the source; throws when it cannot answer. */
  read: () => Promise<T>;
  /** What to show before any good answer. */
  fallback: T;
  /** After a failure the source is left alone this long, so an outage is not hammered. */
  retryAfterMs: number;
  now?: () => number;
  warn?: (message: string) => void;
  /** Names the source in warnings. */
  label: string;
}

/**
 * Answers with the source when it can, else with the last good answer it gave, else with the
 * fallback: a page never fails because the api does. Held per server process.
 */
export class LastGoodReader<T> {
  private lastGood: T | undefined;
  private lastFailureAt = Number.NEGATIVE_INFINITY;
  private readonly now: () => number;
  private readonly warn: (message: string) => void;

  constructor(private readonly options: LastGoodReaderOptions<T>) {
    this.now = options.now ?? Date.now;
    this.warn = options.warn ?? ((message) => console.warn(message));
  }

  async get(): Promise<T> {
    if (this.now() - this.lastFailureAt < this.options.retryAfterMs) return this.saved();
    try {
      this.lastGood = await this.options.read();
      return this.lastGood;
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
