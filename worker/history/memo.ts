export type MemoStats = {
  totalCalls: number;
  uniqueKeys: number;
  dedupedHits: number;
  entries: Array<{ key: string; calls: number }>;
};

/**
 * Deduplicates identical async work within one request / calculation flow.
 * Resolved promises stay cached for the life of the memo instance.
 */
export class RequestMemo {
  private readonly inflight = new Map<string, Promise<unknown>>();
  private readonly callCounts = new Map<string, number>();
  private dedupedHits = 0;

  async run<T>(key: string, factory: () => Promise<T>): Promise<T> {
    this.callCounts.set(key, (this.callCounts.get(key) ?? 0) + 1);
    const existing = this.inflight.get(key);
    if (existing) {
      this.dedupedHits += 1;
      return existing as Promise<T>;
    }

    const promise = factory();
    this.inflight.set(key, promise);
    try {
      return await promise;
    } catch (error) {
      // Allow a later caller in the same flow to retry a failed key.
      this.inflight.delete(key);
      throw error;
    }
  }

  stats(): MemoStats {
    const entries = [...this.callCounts.entries()]
      .map(([key, calls]) => ({ key, calls }))
      .sort((a, b) => a.key.localeCompare(b.key));

    return {
      totalCalls: entries.reduce((sum, entry) => sum + entry.calls, 0),
      uniqueKeys: entries.length,
      dedupedHits: this.dedupedHits,
      entries,
    };
  }
}
